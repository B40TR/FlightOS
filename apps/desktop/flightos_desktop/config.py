from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class DesktopConfig:
    repo_root: Path
    media_root: Path
    videos_dir: Path
    thumbnails_dir: Path
    subtitles_dir: Path
    metadata_dir: Path
    exports_dir: Path
    games_packages_dir: Path
    games_extracted_dir: Path
    desktop_host: str = "127.0.0.1"
    desktop_port: int = 8765
    transfer_port: int = 8766
    stun_port: int = 8767
    max_concurrent_downloads: int = 2


def default_config(media_root: Path | None = None) -> DesktopConfig:
    repo_root = Path(__file__).resolve().parents[3]
    env_media = os.environ.get("FLIGHTOS_MEDIA_DIR")
    root = (
        media_root
        if media_root is not None
        else (Path(env_media) if env_media else repo_root / "FlightOS Media")
    ).resolve()

    cfg = DesktopConfig(
        repo_root=repo_root,
        media_root=root,
        videos_dir=root / "Videos",
        thumbnails_dir=root / "Thumbnails",
        subtitles_dir=root / "Subtitles",
        metadata_dir=root / "Metadata",
        exports_dir=root / "Exports",
        games_packages_dir=root / "Games" / "Packages",
        games_extracted_dir=root / "Games" / "Extracted",
    )
    ensure_media_dirs(cfg)
    return cfg


def ensure_media_dirs(cfg: DesktopConfig) -> None:
    for d in (
        cfg.media_root,
        cfg.videos_dir,
        cfg.thumbnails_dir,
        cfg.subtitles_dir,
        cfg.metadata_dir,
        cfg.exports_dir,
        cfg.games_packages_dir,
        cfg.games_extracted_dir,
    ):
        d.mkdir(parents=True, exist_ok=True)
