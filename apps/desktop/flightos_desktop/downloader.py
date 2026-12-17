from __future__ import annotations

import json
import re
import shutil
import subprocess
import threading
import time
import uuid
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Literal
from urllib.parse import urlparse

from .config import DesktopConfig
from .deps import detect_dependencies
from .media import (
    CompatibilityMode,
    PreparationAction,
    convert_srt_to_vtt,
    decide_preparation,
    execute_preparation,
    probe_media,
)

QualityOption = Literal["best", "2160p", "1440p", "1080p", "720p", "480p", "audio"]

DownloadStatus = Literal[
    "queued",
    "downloading",
    "preparing",
    "completed",
    "failed",
    "cancelled",
]


@dataclass
class DownloadJob:
    id: str
    url: str
    quality: QualityOption
    compatibility_mode: CompatibilityMode
    status: DownloadStatus = "queued"
    title: str = ""
    percent: float = 0.0
    downloaded_bytes: int | None = None
    total_bytes: int | None = None
    speed_text: str = ""
    eta_text: str = ""
    prep_result: PreparationAction | None = None
    prep_reason: str = ""
    output_file: str | None = None
    error: str | None = None
    created_at: float = field(default_factory=time.time)
    updated_at: float = field(default_factory=time.time)

    def to_dict(self) -> dict:
        return asdict(self)


def validate_url(url: str) -> str:
    cleaned = url.strip()
    parsed = urlparse(cleaned)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError(f"Invalid URL (must start with http:// or https://): {url!r}")
    return cleaned


def build_yt_dlp_format(quality: QualityOption, mode: CompatibilityMode) -> str:
    """
    Prefer iPhone-compatible H.264/MP4 + AAC streams at download time so expensive
    post-download transcoding is avoided whenever possible.
    """
    if quality == "audio":
        return "bestaudio[ext=m4a]/bestaudio/best"

    height_map = {
        "2160p": 2160,
        "1440p": 1440,
        "1080p": 1080,
        "720p": 720,
        "480p": 480,
    }
    max_h = height_map.get(quality)
    h_filter = f"[height<={max_h}]" if max_h else ""

    if mode == "max_compatibility":
        return (
            f"bestvideo{h_filter}[vcodec^=avc1][ext=mp4]+bestaudio[ext=m4a]/"
            f"bestvideo{h_filter}[ext=mp4]+bestaudio[ext=m4a]/"
            f"best{h_filter}[ext=mp4]/"
            f"bestvideo{h_filter}+bestaudio/best{h_filter}/best"
        )
    return f"bestvideo{h_filter}+bestaudio/best{h_filter}/best"


def build_yt_dlp_args(
    yt_dlp_path: str,
    url: str,
    quality: QualityOption,
    mode: CompatibilityMode,
    output_template: str,
    ffmpeg_path: str | None = None,
) -> list[str]:
    fmt = build_yt_dlp_format(quality, mode)
    args = [
        yt_dlp_path,
        "--newline",
        "--progress",
        "--no-mtime",
        "--continue",
        "--write-info-json",
        "--write-thumbnail",
        "--write-subs",
        "--sub-langs",
        "en.*,en",
        "--convert-subs",
        "vtt",
        "-f",
        fmt,
        "--merge-output-format",
        "mp4" if quality != "audio" else "m4a",
        "-o",
        output_template,
    ]
    if ffmpeg_path:
        args.extend(["--ffmpeg-location", str(Path(ffmpeg_path).parent)])
    args.append(url)
    return args


_PROGRESS_RE = re.compile(
    r"\[download\]\s+(?P<pct>\d+(?:\.\d+)?)%\s+of\s+~?\s*(?P<total>\S+)"
    r"(?:\s+at\s+(?P<speed>\S+))?(?:\s+ETA\s+(?P<eta>\S+))?"
)


class DownloadManager:
    def __init__(self, config: DesktopConfig) -> None:
        self.config = config
        self._lock = threading.Lock()
        self._jobs: dict[str, DownloadJob] = {}
        self._processes: dict[str, subprocess.Popen] = {}
        self._cancel_flags: set[str] = set()
        self._dl_pool = ThreadPoolExecutor(max_workers=config.max_concurrent_downloads)
        self._ffmpeg_sem = threading.Semaphore(1)

    def enqueue(
        self,
        urls: list[str],
        quality: QualityOption = "1080p",
        compatibility_mode: CompatibilityMode = "max_compatibility",
    ) -> list[DownloadJob]:
        created: list[DownloadJob] = []
        for raw in urls:
            line = raw.strip()
            if not line:
                continue
            url = validate_url(line)
            job = DownloadJob(
                id=uuid.uuid4().hex[:12],
                url=url,
                quality=quality,
                compatibility_mode=compatibility_mode,
                title=url,
            )
            with self._lock:
                self._jobs[job.id] = job
            created.append(job)
            self._dl_pool.submit(self._run_job, job.id)
        return created

    def list_jobs(self) -> list[dict]:
        with self._lock:
            return [
                j.to_dict()
                for j in sorted(self._jobs.values(), key=lambda x: x.created_at, reverse=True)
            ]

    def cancel_job(self, job_id: str) -> bool:
        with self._lock:
            job = self._jobs.get(job_id)
            if not job:
                return False
            self._cancel_flags.add(job_id)
            proc = self._processes.get(job_id)
            if proc and proc.poll() is None:
                proc.terminate()
            job.status = "cancelled"
            job.updated_at = time.time()
            return True

    def retry_job(self, job_id: str) -> DownloadJob | None:
        with self._lock:
            old = self._jobs.get(job_id)
            if not old:
                return None
            self._cancel_flags.discard(job_id)
            old.status = "queued"
            old.percent = 0.0
            old.error = None
            old.speed_text = ""
            old.eta_text = ""
            old.updated_at = time.time()
        self._dl_pool.submit(self._run_job, job_id)
        return old

    def _run_job(self, job_id: str) -> None:
        deps = detect_dependencies()
        yt_dlp = deps["yt-dlp"].path
        ffmpeg = deps["ffmpeg"].path
        ffprobe = deps["ffprobe"].path

        with self._lock:
            job = self._jobs.get(job_id)
            if not job or job_id in self._cancel_flags:
                return
            if not yt_dlp:
                job.status = "failed"
                job.error = "yt-dlp is not installed. Run SETUP_FLIGHTOS.bat first."
                job.updated_at = time.time()
                return
            job.status = "downloading"
            job.updated_at = time.time()

        staging_dir = self.config.videos_dir / f".staging_{job_id}"
        staging_dir.mkdir(parents=True, exist_ok=True)
        out_tpl = str(staging_dir / "%(title).120s [%(id)s].%(ext)s")

        args = build_yt_dlp_args(
            yt_dlp_path=yt_dlp,
            url=job.url,
            quality=job.quality,
            mode=job.compatibility_mode,
            output_template=out_tpl,
            ffmpeg_path=ffmpeg,
        )

        try:
            proc = subprocess.Popen(
                args,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                text=True,
                encoding="utf-8",
                errors="replace",
            )
            with self._lock:
                self._processes[job_id] = proc

            last_lines: list[str] = []
            assert proc.stdout is not None
            for line in proc.stdout:
                stripped = line.strip()
                if stripped:
                    last_lines.append(stripped)
                    if len(last_lines) > 25:
                        last_lines.pop(0)
                m = _PROGRESS_RE.search(stripped)
                if m:
                    with self._lock:
                        job.percent = float(m.group("pct"))
                        job.speed_text = m.group("speed") or ""
                        job.eta_text = m.group("eta") or ""
                        job.updated_at = time.time()
                elif stripped.startswith("[download] Destination:"):
                    dest_name = Path(stripped.split("Destination:", 1)[1].strip()).stem
                    with self._lock:
                        job.title = dest_name
                        job.updated_at = time.time()

            rc = proc.wait()
            with self._lock:
                self._processes.pop(job_id, None)
                if job_id in self._cancel_flags:
                    job.status = "cancelled"
                    job.updated_at = time.time()
                    shutil.rmtree(staging_dir, ignore_errors=True)
                    return

            if rc != 0:
                raise RuntimeError(f"yt-dlp exited with code {rc}: {' | '.join(last_lines[-3:])}")

            # Organize downloaded files from staging_dir
            media_exts = {".mp4", ".m4v", ".mov", ".mkv", ".webm", ".m4a", ".mp3", ".opus"}
            media_files = [p for p in staging_dir.iterdir() if p.is_file() and p.suffix.lower() in media_exts]
            if not media_files:
                raise RuntimeError("Download finished but no output media file was found.")

            main_media = max(media_files, key=lambda p: p.stat().st_size)
            final_stem = main_media.stem

            # Move metadata & thumbnails & subtitles into structured folders
            for p in staging_dir.iterdir():
                if not p.is_file() or p == main_media:
                    continue
                suf = p.suffix.lower()
                if suf == ".json" and p.name.endswith(".info.json"):
                    shutil.move(str(p), str(self.config.metadata_dir / p.name))
                elif suf in {".jpg", ".jpeg", ".png", ".webp"}:
                    shutil.move(str(p), str(self.config.thumbnails_dir / p.name))
                elif suf == ".vtt":
                    shutil.move(str(p), str(self.config.subtitles_dir / p.name))
                elif suf == ".srt":
                    convert_srt_to_vtt(p, self.config.subtitles_dir / (p.stem + ".vtt"))
                    p.unlink(missing_ok=True)

            # Smart Media Preparation (serialized via semaphore to avoid multiple heavy FFmpeg jobs)
            with self._lock:
                job.status = "preparing"
                job.title = final_stem
                job.percent = 100.0
                job.updated_at = time.time()

            final_path = self.config.videos_dir / main_media.name
            shutil.move(str(main_media), str(final_path))
            shutil.rmtree(staging_dir, ignore_errors=True)

            prep_action: PreparationAction = "Requires Compatibility Verification"
            prep_reason = "FFprobe not available; kept downloaded file as-is."
            if ffprobe and ffmpeg:
                with self._ffmpeg_sem:
                    info = probe_media(final_path, ffprobe)
                    decision = decide_preparation(info, job.compatibility_mode)
                    prep_action = decision.action
                    prep_reason = decision.reason
                    if decision.needs_ffmpeg:
                        prepared_path = self.config.videos_dir / f"{final_stem}{decision.output_ext}"
                        if prepared_path == final_path:
                            prepared_path = self.config.videos_dir / f"{final_stem}_iphone{decision.output_ext}"
                        final_path = execute_preparation(final_path, prepared_path, decision, ffmpeg)

            # Write FlightOS metadata sidecar
            meta_file = self.config.metadata_dir / f"{final_path.stem}.flightos.json"
            meta_payload = {
                "id": job.id,
                "title": final_path.stem,
                "fileName": final_path.name,
                "sizeBytes": final_path.stat().st_size,
                "sourceUrl": job.url,
                "quality": job.quality,
                "prepResult": prep_action,
                "prepReason": prep_reason,
                "addedAt": time.time(),
            }
            meta_file.write_text(json.dumps(meta_payload, indent=2), encoding="utf-8")

            with self._lock:
                job.status = "completed"
                job.prep_result = prep_action
                job.prep_reason = prep_reason
                job.output_file = final_path.name
                job.updated_at = time.time()
        except Exception as exc:
            shutil.rmtree(staging_dir, ignore_errors=True)
            with self._lock:
                self._processes.pop(job_id, None)
                if job_id not in self._cancel_flags:
                    job.status = "failed"
                    job.error = str(exc)
                    job.updated_at = time.time()
