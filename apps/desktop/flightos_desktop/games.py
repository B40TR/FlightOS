from __future__ import annotations

import json
import re
import shutil
import tempfile
import time
import zipfile
from pathlib import Path

from .config import DesktopConfig

GAME_ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{1,47}$")
SEMVER_RE = re.compile(r"^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$")
VALID_ORIENTATIONS = {"portrait", "landscape", "any"}
MAX_FILES = 2000
MAX_UNCOMPRESSED_BYTES = 256 * 1024 * 1024
MAX_COMPRESSION_RATIO = 120.0


def slugify_game_id(raw: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", raw.lower()).strip("-")
    if len(slug) < 2:
        slug = f"game-{int(time.time()) % 100000}"
    return slug[:48]


def is_safe_rel_path(rel: str) -> bool:
    if not rel or rel.startswith("/") or rel.startswith("\\") or "\x00" in rel:
        return False
    if ":" in rel.split("/")[0]:
        return False
    parts = rel.replace("\\", "/").split("/")
    return all(p not in {"", ".", ".."} for p in parts)


def default_manifest(name: str, entry: str = "index.html") -> dict:
    return {
        "schemaVersion": 1,
        "id": slugify_game_id(name),
        "name": name.strip() or "Untitled Game",
        "version": "1.0.0",
        "description": "Offline HTML5 game imported into FlightOS.",
        "entry": entry,
        "orientation": "any",
        "engine": "html",
        "offline": True,
        "sdkVersion": 1,
        "saveVersion": 1,
        "recommendedFPS": 30,
    }


def validate_manifest(data: dict, files: set[str]) -> list[str]:
    errors: list[str] = []
    if not isinstance(data, dict):
        return ["game.json phải là JSON object."]
    if data.get("schemaVersion") != 1:
        errors.append(f"schemaVersion không được hỗ trợ: {data.get('schemaVersion')!r} (cần 1).")
    gid = data.get("id")
    if not isinstance(gid, str) or not GAME_ID_RE.match(gid):
        errors.append(f"id không hợp lệ: {gid!r}.")
    if not isinstance(data.get("name"), str) or not data["name"].strip():
        errors.append("Thiếu trường 'name'.")
    ver = data.get("version")
    if not isinstance(ver, str) or not SEMVER_RE.match(ver):
        errors.append(f"version không hợp lệ: {ver!r}.")
    entry = data.get("entry")
    if not isinstance(entry, str) or not is_safe_rel_path(entry) or entry.replace("\\", "/") not in files:
        errors.append(f"Không tìm thấy tệp entry {entry!r} trong gói.")
    if data.get("orientation") not in VALID_ORIENTATIONS:
        errors.append(f"orientation không hợp lệ: {data.get('orientation')!r}.")
    if data.get("offline") is not True:
        errors.append("offline phải là true.")
    if data.get("sdkVersion") != 1:
        errors.append(f"sdkVersion không được hỗ trợ: {data.get('sdkVersion')!r}.")
    if not isinstance(data.get("saveVersion"), int) or data["saveVersion"] < 1:
        errors.append("saveVersion phải là số nguyên >= 1.")
    return errors


class DesktopGameManager:
    def __init__(self, cfg: DesktopConfig) -> None:
        self.cfg = cfg

    def list_games(self) -> list[dict]:
        items: list[dict] = []
        for pkg in sorted(self.cfg.games_packages_dir.glob("*.flightgame"), key=lambda p: p.stat().st_mtime, reverse=True):
            gid = pkg.stem
            extracted = self.cfg.games_extracted_dir / gid
            manifest_path = extracted / "game.json"
            manifest = {}
            if manifest_path.is_file():
                try:
                    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
                except Exception:
                    manifest = {}
            items.append(
                {
                    "id": manifest.get("id") or gid,
                    "name": manifest.get("name") or gid,
                    "version": manifest.get("version") or "1.0.0",
                    "description": manifest.get("description") or "",
                    "orientation": manifest.get("orientation") or "any",
                    "engine": manifest.get("engine") or "html",
                    "author": manifest.get("author") or "",
                    "genre": manifest.get("genre") or "",
                    "entry": manifest.get("entry") or "index.html",
                    "packageFile": pkg.name,
                    "packageSizeBytes": pkg.stat().st_size,
                    "updatedAt": pkg.stat().st_mtime,
                }
            )
        return items

    def import_folder(self, folder_path: Path) -> dict:
        if not folder_path.is_dir():
            raise ValueError(f"Thư mục không tồn tại: {folder_path}")

        with tempfile.TemporaryDirectory() as tmp:
            stage = Path(tmp) / "stage"
            stage.mkdir()
            files: set[str] = set()
            total_bytes = 0
            for p in folder_path.rglob("*"):
                if not p.is_file():
                    continue
                rel = p.relative_to(folder_path).as_posix()
                if rel.startswith(".") or "/." in rel:
                    continue
                if not is_safe_rel_path(rel):
                    raise ValueError(f"Đường dẫn không an toàn: {rel}")
                total_bytes += p.stat().st_size
                if len(files) >= MAX_FILES or total_bytes > MAX_UNCOMPRESSED_BYTES:
                    raise ValueError("Gói game vượt quá giới hạn dung lượng (256 MB) hoặc số tệp (2000).")
                dest = stage / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(p, dest)
                files.add(rel)

            return self._finalize_staged_game(stage, files, fallback_name=folder_path.name)

    def import_archive_bytes(self, filename: str, raw_bytes: bytes) -> dict:
        lower = filename.lower()
        with tempfile.TemporaryDirectory() as tmp:
            stage = Path(tmp) / "stage"
            stage.mkdir()
            files: set[str] = set()

            if lower.endswith(".html") or lower.endswith(".htm"):
                (stage / "index.html").write_bytes(raw_bytes)
                files.add("index.html")
                return self._finalize_staged_game(stage, files, fallback_name=Path(filename).stem)

            if not (lower.endswith(".zip") or lower.endswith(".flightgame")):
                raise ValueError("Chỉ hỗ trợ tệp .flightgame, .zip, hoặc .html.")

            arc_path = Path(tmp) / "upload.zip"
            arc_path.write_bytes(raw_bytes)
            try:
                with zipfile.ZipFile(arc_path, "r") as zf:
                    infos = [i for i in zf.infolist() if not i.is_dir()]
                    if len(infos) > MAX_FILES:
                        raise ValueError(f"ZIP bomb check: quá nhiều tệp ({len(infos)} > {MAX_FILES}).")

                    raw_names = [i.filename.replace("\\", "/") for i in infos]
                    prefix = ""
                    if raw_names and all("/" in n for n in raw_names):
                        roots = {n.split("/", 1)[0] for n in raw_names}
                        if len(roots) == 1 and "game.json" not in raw_names:
                            prefix = next(iter(roots)) + "/"

                    total_uncompressed = 0
                    for info in infos:
                        name = info.filename.replace("\\", "/")
                        if prefix and name.startswith(prefix):
                            name = name[len(prefix) :]
                        if not is_safe_rel_path(name):
                            raise ValueError(f"Đường dẫn không an toàn trong gói nén: {info.filename!r}")
                        if name in files:
                            raise ValueError(f"Trùng đường dẫn trong gói nén: {name!r}")
                        if info.compress_size > 0 and (info.file_size / info.compress_size) > MAX_COMPRESSION_RATIO and info.file_size > 1024 * 1024:
                            raise ValueError(f"Phát hiện tỷ lệ nén bất thường (ZIP bomb): {name!r}")
                        total_uncompressed += info.file_size
                        if total_uncompressed > MAX_UNCOMPRESSED_BYTES:
                            raise ValueError("Tổng dung lượng giải nén vượt quá 256 MB.")

                        dest = stage / name
                        dest.parent.mkdir(parents=True, exist_ok=True)
                        with zf.open(info, "r") as src_f, dest.open("wb") as dst_f:
                            shutil.copyfileobj(src_f, dst_f)
                        files.add(name)
            except zipfile.BadZipFile as exc:
                raise ValueError("Tệp nén không hợp lệ hoặc bị hỏng.") from exc

            return self._finalize_staged_game(stage, files, fallback_name=Path(filename).stem)

    def _finalize_staged_game(self, stage: Path, files: set[str], fallback_name: str) -> dict:
        manifest_path = stage / "game.json"
        auto_generated = False
        if manifest_path.is_file():
            manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        else:
            if "index.html" not in files:
                raise ValueError("Thiếu game.json và không tìm thấy index.html ở thư mục gốc.")
            manifest = default_manifest(fallback_name, entry="index.html")
            manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
            files.add("game.json")
            auto_generated = True

        errors = validate_manifest(manifest, files)
        if errors:
            raise ValueError("Gói game không hợp lệ: " + " | ".join(errors))

        gid = manifest["id"]
        target_extracted = self.cfg.games_extracted_dir / gid
        if target_extracted.exists():
            shutil.rmtree(target_extracted)
        shutil.copytree(stage, target_extracted)

        pkg_path = self._repackage(gid, target_extracted)
        return {
            "id": gid,
            "name": manifest["name"],
            "version": manifest["version"],
            "packageFile": pkg_path.name,
            "packageSizeBytes": pkg_path.stat().st_size,
            "autoGeneratedManifest": auto_generated,
        }

    def _repackage(self, gid: str, extracted_dir: Path) -> Path:
        pkg_path = self.cfg.games_packages_dir / f"{gid}.flightgame"
        tmp_pkg = pkg_path.with_suffix(".tmp")
        with zipfile.ZipFile(tmp_pkg, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
            for p in sorted(extracted_dir.rglob("*")):
                if not p.is_file():
                    continue
                rel = p.relative_to(extracted_dir).as_posix()
                zf.write(p, arcname=rel)
        tmp_pkg.replace(pkg_path)
        return pkg_path

    def update_metadata(self, gid: str, patch: dict) -> dict:
        if not GAME_ID_RE.match(gid):
            raise ValueError("Invalid game id.")
        extracted = self.cfg.games_extracted_dir / gid
        manifest_path = extracted / "game.json"
        if not manifest_path.is_file():
            raise FileNotFoundError(f"Không tìm thấy game {gid}")

        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        for field_name in ("name", "description", "version", "orientation", "author", "genre"):
            if field_name in patch and patch[field_name] is not None:
                val = str(patch[field_name]).strip()
                if field_name == "orientation" and val not in VALID_ORIENTATIONS:
                    continue
                if field_name == "version" and not SEMVER_RE.match(val):
                    continue
                if field_name == "name" and not val:
                    continue
                manifest[field_name] = val

        manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
        pkg_path = self._repackage(gid, extracted)
        return {"id": gid, "manifest": manifest, "packageSizeBytes": pkg_path.stat().st_size}

    def delete_game(self, gid: str) -> bool:
        if not GAME_ID_RE.match(gid):
            return False
        pkg = self.cfg.games_packages_dir / f"{gid}.flightgame"
        extracted = self.cfg.games_extracted_dir / gid
        existed = pkg.exists() or extracted.exists()
        pkg.unlink(missing_ok=True)
        if extracted.exists():
            shutil.rmtree(extracted, ignore_errors=True)
        return existed

    def resolve_preview_file(self, gid: str, rel_path: str) -> Path | None:
        if not GAME_ID_RE.match(gid) or not is_safe_rel_path(rel_path):
            return None
        base = (self.cfg.games_extracted_dir / gid).resolve()
        candidate = (base / rel_path).resolve()
        try:
            candidate.relative_to(base)
        except ValueError:
            return None
        return candidate if candidate.is_file() else None
