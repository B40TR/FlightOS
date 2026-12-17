#!/usr/bin/env python3
"""
FlightOS Game Validation & Packaging Utility (.flightgame).

Usage:
  python flightgame_tool.py validate <folder-or-archive>
  python flightgame_tool.py package <folder> [--output <file.flightgame>]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from dataclasses import dataclass, field
from pathlib import Path

GAME_ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,47}$")
SEMVER_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$")
VALID_ORIENTATIONS = {"portrait", "landscape", "any"}
VALID_ENGINES = {"canvas2d", "webgl", "threejs", "phaser", "pixijs", "html", "wasm", "other"}
REMOTE_URL_RE = re.compile(r"https?://(?:fonts\.googleapis|cdn\.|unpkg\.com|cdnjs\.)", re.IGNORECASE)

MAX_FILES = 2000
MAX_UNCOMPRESSED_BYTES = 256 * 1024 * 1024  # 256 MB
MAX_COMPRESSION_RATIO = 120.0


@dataclass
class ValidationResult:
    valid: bool
    manifest: dict | None = None
    file_count: int = 0
    total_bytes: int = 0
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)


def is_safe_rel_path(rel: str) -> bool:
    if not rel or rel.startswith("/") or rel.startswith("\\") or "\x00" in rel:
        return False
    if ":" in rel.split("/")[0]:
        return False
    parts = rel.replace("\\", "/").split("/")
    return all(p not in {"", ".", ".."} for p in parts)


def validate_manifest_dict(data: dict, available_files: set[str]) -> tuple[list[str], list[str]]:
    errors: list[str] = []
    warnings: list[str] = []

    if not isinstance(data, dict):
        return ["game.json must be a JSON object."], warnings

    if data.get("schemaVersion") != 1:
        errors.append(f"Unsupported schemaVersion: {data.get('schemaVersion')!r} (expected 1).")

    gid = data.get("id")
    if not isinstance(gid, str) or not GAME_ID_RE.match(gid):
        errors.append(f"Invalid game id {gid!r}: must match ^[a-z0-9][a-z0-9-]{{1,47}}$.")

    name = data.get("name")
    if not isinstance(name, str) or not name.strip():
        errors.append("Manifest 'name' is required.")

    version = data.get("version")
    if not isinstance(version, str) or not SEMVER_RE.match(version):
        errors.append(f"Invalid 'version' {version!r}: expected semver like 1.0.0.")

    entry = data.get("entry")
    if not isinstance(entry, str) or not is_safe_rel_path(entry):
        errors.append(f"Invalid 'entry' path: {entry!r}.")
    elif entry.replace("\\", "/") not in available_files:
        errors.append(f"Entry file {entry!r} not found in package.")

    for opt_key in ("icon", "cover"):
        val = data.get(opt_key)
        if val:
            if not isinstance(val, str) or not is_safe_rel_path(val):
                errors.append(f"Invalid '{opt_key}' path: {val!r}.")
            elif val.replace("\\", "/") not in available_files:
                warnings.append(f"Referenced {opt_key} file {val!r} not found in package.")

    if data.get("orientation") not in VALID_ORIENTATIONS:
        errors.append(f"Invalid 'orientation': {data.get('orientation')!r}.")

    if data.get("engine") not in VALID_ENGINES:
        warnings.append(f"Unrecognized 'engine': {data.get('engine')!r}.")

    if data.get("offline") is not True:
        errors.append("Manifest 'offline' must be true.")

    if data.get("sdkVersion") != 1:
        errors.append(f"Unsupported 'sdkVersion': {data.get('sdkVersion')!r} (expected 1).")

    if not isinstance(data.get("saveVersion"), int) or data["saveVersion"] < 1:
        errors.append("Manifest 'saveVersion' must be an integer >= 1.")

    fps = data.get("recommendedFPS")
    if not isinstance(fps, int) or fps < 15 or fps > 60:
        warnings.append("Manifest 'recommendedFPS' should be between 15 and 60.")

    return errors, warnings


def validate_folder(folder: Path) -> ValidationResult:
    res = ValidationResult(valid=False)
    if not folder.is_dir():
        res.errors.append(f"Folder does not exist: {folder}")
        return res

    files: set[str] = set()
    total_bytes = 0
    for p in folder.rglob("*"):
        if not p.is_file():
            continue
        rel = p.relative_to(folder).as_posix()
        if rel.startswith(".") or "/." in rel:
            continue
        if not is_safe_rel_path(rel):
            res.errors.append(f"Unsafe file path: {rel}")
            continue
        files.add(rel)
        total_bytes += p.stat().st_size

    res.file_count = len(files)
    res.total_bytes = total_bytes

    if len(files) > MAX_FILES:
        res.errors.append(f"Too many files ({len(files)} > {MAX_FILES}).")
    if total_bytes > MAX_UNCOMPRESSED_BYTES:
        res.errors.append(f"Package exceeds 256 MB uncompressed limit ({total_bytes} bytes).")

    manifest_path = folder / "game.json"
    if not manifest_path.is_file():
        res.errors.append("Missing required game.json at root of game folder.")
        return res

    try:
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        res.errors.append(f"Failed to parse game.json: {exc}")
        return res

    res.manifest = manifest
    m_err, m_warn = validate_manifest_dict(manifest, files)
    res.errors.extend(m_err)
    res.warnings.extend(m_warn)

    # Check entry HTML for accidental remote CDN dependencies
    entry_rel = manifest.get("entry")
    if isinstance(entry_rel, str) and entry_rel in files:
        html_text = (folder / entry_rel).read_text(encoding="utf-8", errors="ignore")
        if REMOTE_URL_RE.search(html_text):
            res.warnings.append("Entry HTML appears to reference a remote CDN/Google Fonts URL; bundle all assets locally for offline play.")

    res.valid = len(res.errors) == 0
    return res


def validate_archive(archive_path: Path) -> ValidationResult:
    res = ValidationResult(valid=False)
    if not archive_path.is_file():
        res.errors.append(f"Archive not found: {archive_path}")
        return res

    try:
        with zipfile.ZipFile(archive_path, "r") as zf:
            infos = [i for i in zf.infolist() if not i.is_dir()]
            if len(infos) > MAX_FILES:
                res.errors.append(f"ZIP bomb check: too many entries ({len(infos)} > {MAX_FILES}).")
                return res

            # Detect optional single root folder wrapper
            raw_names = [i.filename.replace("\\", "/") for i in infos]
            prefix = ""
            if raw_names and all("/" in n for n in raw_names):
                first_segs = {n.split("/", 1)[0] for n in raw_names}
                if len(first_segs) == 1 and "game.json" not in raw_names:
                    prefix = next(iter(first_segs)) + "/"

            seen: set[str] = set()
            total_uncompressed = 0
            manifest_bytes: bytes | None = None

            for info in infos:
                name = info.filename.replace("\\", "/")
                if prefix and name.startswith(prefix):
                    name = name[len(prefix) :]
                if not is_safe_rel_path(name):
                    res.errors.append(f"Unsafe archive entry path (traversal blocked): {info.filename!r}")
                    continue
                if name in seen:
                    res.errors.append(f"Duplicate archive entry path: {name!r}")
                    continue
                seen.add(name)

                total_uncompressed += info.file_size
                if info.compress_size > 0 and (info.file_size / info.compress_size) > MAX_COMPRESSION_RATIO and info.file_size > 1024 * 1024:
                    res.errors.append(f"ZIP bomb check: suspicious compression ratio on {name!r}.")
                if total_uncompressed > MAX_UNCOMPRESSED_BYTES:
                    res.errors.append("ZIP bomb check: uncompressed size exceeds 256 MB limit.")
                    return res

                if name == "game.json":
                    manifest_bytes = zf.read(info)

            res.file_count = len(seen)
            res.total_bytes = total_uncompressed

            if manifest_bytes is None:
                res.errors.append("Missing required game.json in archive.")
                return res

            manifest = json.loads(manifest_bytes.decode("utf-8"))
            res.manifest = manifest
            m_err, m_warn = validate_manifest_dict(manifest, seen)
            res.errors.extend(m_err)
            res.warnings.extend(m_warn)
    except zipfile.BadZipFile:
        res.errors.append("Invalid or corrupted ZIP/.flightgame archive.")
    except Exception as exc:
        res.errors.append(f"Archive validation failed: {exc}")

    res.valid = len(res.errors) == 0
    return res


def package_folder(folder: Path, output_path: Path | None = None) -> tuple[Path, ValidationResult]:
    val = validate_folder(folder)
    if not val.valid or not val.manifest:
        raise ValueError("Cannot package invalid game:\n- " + "\n- ".join(val.errors))

    gid = val.manifest["id"]
    ver = val.manifest["version"]
    out = output_path or (folder.parent / f"{gid}-{ver}.flightgame")
    out.parent.mkdir(parents=True, exist_ok=True)

    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for p in sorted(folder.rglob("*")):
            if not p.is_file():
                continue
            rel = p.relative_to(folder).as_posix()
            if rel.startswith(".") or "/." in rel:
                continue
            zf.write(p, arcname=rel)

    return out, val


def main() -> int:
    parser = argparse.ArgumentParser(description="FlightOS .flightgame validator and packager")
    sub = parser.add_subparsers(dest="cmd", required=True)

    p_val = sub.add_parser("validate", help="Validate a game folder or .flightgame/.zip archive")
    p_val.add_argument("target", type=Path)

    p_pkg = sub.add_parser("package", help="Validate and package a game folder into .flightgame")
    p_pkg.add_argument("folder", type=Path)
    p_pkg.add_argument("--output", "-o", type=Path, default=None)

    args = parser.parse_args()
    if args.cmd == "validate":
        target: Path = args.target
        res = validate_folder(target) if target.is_dir() else validate_archive(target)
        print(json.dumps({
            "valid": res.valid,
            "fileCount": res.file_count,
            "totalBytes": res.total_bytes,
            "errors": res.errors,
            "warnings": res.warnings,
            "manifest": res.manifest,
        }, indent=2, ensure_ascii=False))
        return 0 if res.valid else 1

    if args.cmd == "package":
        out, val = package_folder(args.folder, args.output)
        print(f"Packaged: {out} ({out.stat().st_size} bytes, {val.file_count} files)")
        if val.warnings:
            print("Warnings:")
            for w in val.warnings:
                print(f"  - {w}")
        return 0

    return 1


if __name__ == "__main__":
    sys.exit(main())
