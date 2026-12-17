from __future__ import annotations

import os
import shutil
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path


@dataclass
class DependencyInfo:
    name: str
    available: bool
    path: str | None
    version: str | None
    install_hint: str


def _search_windows_extra_paths(exe_name: str) -> str | None:
    """Search common Windows install locations (including winget packages & Python Scripts)."""
    found = shutil.which(exe_name)
    if found:
        return found

    candidates: list[Path] = []
    py_scripts = Path(sys.executable).parent / "Scripts" / f"{exe_name}.exe"
    candidates.append(py_scripts)

    local_app = os.environ.get("LOCALAPPDATA")
    if local_app:
        winget_links = Path(local_app) / "Microsoft" / "WinGet" / "Links" / f"{exe_name}.exe"
        candidates.append(winget_links)
        winget_pkgs = Path(local_app) / "Microsoft" / "WinGet" / "Packages"
        if winget_pkgs.exists():
            for match in winget_pkgs.rglob(f"{exe_name}.exe"):
                candidates.append(match)
                break

    for c in candidates:
        if c.is_file():
            return str(c)
    return None


def _get_version(exe_path: str, args: list[str]) -> str | None:
    try:
        proc = subprocess.run(
            [exe_path, *args],
            capture_output=True,
            text=True,
            timeout=5,
            check=False,
        )
        out = (proc.stdout or proc.stderr or "").strip().splitlines()
        return out[0].strip() if out else None
    except Exception:
        return None


def detect_dependencies() -> dict[str, DependencyInfo]:
    py_ver = f"Python {sys.version.split()[0]}"
    yt_dlp_path = _search_windows_extra_paths("yt-dlp")
    ffmpeg_path = _search_windows_extra_paths("ffmpeg")
    ffprobe_path = _search_windows_extra_paths("ffprobe")

    return {
        "python": DependencyInfo(
            name="python",
            available=True,
            path=sys.executable,
            version=py_ver,
            install_hint="Install Python 3.11+ from https://www.python.org/downloads/",
        ),
        "yt-dlp": DependencyInfo(
            name="yt-dlp",
            available=yt_dlp_path is not None,
            path=yt_dlp_path,
            version=_get_version(yt_dlp_path, ["--version"]) if yt_dlp_path else None,
            install_hint="Run SETUP_FLIGHTOS.bat or: python -m pip install -U yt-dlp",
        ),
        "ffmpeg": DependencyInfo(
            name="ffmpeg",
            available=ffmpeg_path is not None,
            path=ffmpeg_path,
            version=_get_version(ffmpeg_path, ["-version"]) if ffmpeg_path else None,
            install_hint="Run SETUP_FLIGHTOS.bat or: winget install --id Gyan.FFmpeg --exact",
        ),
        "ffprobe": DependencyInfo(
            name="ffprobe",
            available=ffprobe_path is not None,
            path=ffprobe_path,
            version=_get_version(ffprobe_path, ["-version"]) if ffprobe_path else None,
            install_hint="Included with FFmpeg (winget install --id Gyan.FFmpeg --exact)",
        ),
    }
