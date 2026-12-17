from __future__ import annotations

import json
import re
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

PreparationAction = Literal[
    "Original",
    "Remuxed",
    "Audio Transcoded",
    "Video Transcoded",
    "Fully Transcoded",
    "Requires Compatibility Verification",
]

CompatibilityMode = Literal["max_compatibility", "preserve_original"]

IPHONE_VIDEO_CODECS = {"h264", "hevc", "h265"}
IPHONE_AUDIO_CODECS = {"aac", "mp3", "alac", "ac3", "eac3"}
IPHONE_CONTAINERS = {"mp4", "m4v", "mov"}


@dataclass
class MediaProbeInfo:
    path: Path
    container: str
    duration_sec: float | None
    size_bytes: int
    video_codec: str | None
    audio_codec: str | None
    width: int | None
    height: int | None
    pix_fmt: str | None


@dataclass
class PreparationDecision:
    action: PreparationAction
    needs_ffmpeg: bool
    ffmpeg_args: list[str]
    reason: str
    output_ext: str = ".mp4"


def parse_ffprobe_json(raw: dict, file_path: Path) -> MediaProbeInfo:
    fmt = raw.get("format") or {}
    streams = raw.get("streams") or []
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), None)
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    format_names = str(fmt.get("format_name", "")).lower().split(",")
    ext = file_path.suffix.lower().lstrip(".")
    container = ext if ext in IPHONE_CONTAINERS else (format_names[0] if format_names else ext)

    duration_raw = fmt.get("duration")
    try:
        duration_sec = float(duration_raw) if duration_raw is not None else None
    except (TypeError, ValueError):
        duration_sec = None

    try:
        size_bytes = int(fmt.get("size") or (file_path.stat().st_size if file_path.exists() else 0))
    except (TypeError, ValueError):
        size_bytes = 0

    return MediaProbeInfo(
        path=file_path,
        container=container,
        duration_sec=duration_sec,
        size_bytes=size_bytes,
        video_codec=str(v_stream.get("codec_name", "")).lower() or None if v_stream else None,
        audio_codec=str(a_stream.get("codec_name", "")).lower() or None if a_stream else None,
        width=int(v_stream["width"]) if v_stream and v_stream.get("width") else None,
        height=int(v_stream["height"]) if v_stream and v_stream.get("height") else None,
        pix_fmt=str(v_stream.get("pix_fmt", "")).lower() or None if v_stream else None,
    )


def probe_media(file_path: Path, ffprobe_path: str) -> MediaProbeInfo:
    proc = subprocess.run(
        [
            ffprobe_path,
            "-v",
            "quiet",
            "-print_format",
            "json",
            "-show_format",
            "-show_streams",
            str(file_path),
        ],
        capture_output=True,
        text=True,
        timeout=30,
        check=True,
    )
    data = json.loads(proc.stdout or "{}")
    return parse_ffprobe_json(data, file_path)


def decide_preparation(
    info: MediaProbeInfo,
    mode: CompatibilityMode = "max_compatibility",
) -> PreparationDecision:
    """
    Smart Media Preparation decision order:
    1. Keep original if already compatible (MP4 + H.264/HEVC + AAC/compatible audio).
    2. Remux without re-encoding if only container is unsuitable.
    3. Transcode audio only if video is compatible and audio is not.
    4. Transcode video (or both) only when strictly required.
    """
    is_audio_only = info.video_codec is None and info.audio_codec is not None
    if is_audio_only:
        if info.container in {"m4a", "mp3", "mp4"} and info.audio_codec in {"aac", "mp3"}:
            return PreparationDecision(
                action="Original",
                needs_ffmpeg=False,
                ffmpeg_args=[],
                reason=f"Audio-only {info.audio_codec} in {info.container} is already iPhone compatible.",
                output_ext=info.path.suffix.lower() or ".m4a",
            )
        return PreparationDecision(
            action="Audio Transcoded",
            needs_ffmpeg=True,
            ffmpeg_args=["-vn", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"],
            reason=f"Converting audio codec ({info.audio_codec}) to AAC M4A for iPhone compatibility.",
            output_ext=".m4a",
        )

    v_ok = info.video_codec in (
        {"h264"} if mode == "max_compatibility" else IPHONE_VIDEO_CODECS
    )
    # In max_compatibility mode, HEVC is still broadly native on modern iPhones (iPhone 7+ / iOS 11+);
    # avoid wasting hours transcoding HEVC unless pixel format is unsupported (>10-bit or unusual).
    if info.video_codec in {"hevc", "h265"} and info.pix_fmt in {None, "yuv420p", "yuv420p10le"}:
        v_ok = True

    a_ok = info.audio_codec is None or info.audio_codec in IPHONE_AUDIO_CODECS
    container_ok = info.container in IPHONE_CONTAINERS

    if v_ok and a_ok and container_ok:
        return PreparationDecision(
            action="Original",
            needs_ffmpeg=False,
            ffmpeg_args=[],
            reason=f"Already compatible ({info.container}, {info.video_codec}, {info.audio_codec or 'no audio'}). No re-encoding needed.",
            output_ext=".mp4",
        )

    if v_ok and a_ok and not container_ok:
        args = ["-c", "copy", "-movflags", "+faststart"]
        if info.video_codec in {"hevc", "h265"}:
            args = ["-c", "copy", "-tag:v", "hvc1", "-movflags", "+faststart"]
        return PreparationDecision(
            action="Remuxed",
            needs_ffmpeg=True,
            ffmpeg_args=args,
            reason=f"Streams ({info.video_codec}/{info.audio_codec}) are compatible; remuxing from {info.container} to fast-start MP4.",
            output_ext=".mp4",
        )

    if v_ok and not a_ok:
        args = ["-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
        if info.video_codec in {"hevc", "h265"}:
            args = ["-c:v", "copy", "-tag:v", "hvc1", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart"]
        return PreparationDecision(
            action="Audio Transcoded",
            needs_ffmpeg=True,
            ffmpeg_args=args,
            reason=f"Video ({info.video_codec}) is compatible; transcoding audio ({info.audio_codec}) to AAC.",
            output_ext=".mp4",
        )

    if not v_ok and a_ok:
        return PreparationDecision(
            action="Video Transcoded",
            needs_ffmpeg=True,
            ffmpeg_args=[
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "20",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "copy",
                "-movflags",
                "+faststart",
            ],
            reason=f"Video codec ({info.video_codec}) is not natively supported on iPhone; transcoding video to H.264.",
            output_ext=".mp4",
        )

    return PreparationDecision(
        action="Fully Transcoded",
        needs_ffmpeg=True,
        ffmpeg_args=[
            "-c:v",
            "libx264",
            "-preset",
            "veryfast",
            "-crf",
            "20",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-movflags",
            "+faststart",
        ],
        reason=f"Both video ({info.video_codec}) and audio ({info.audio_codec}) need conversion to H.264/AAC MP4.",
        output_ext=".mp4",
    )


def execute_preparation(
    input_path: Path,
    output_path: Path,
    decision: PreparationDecision,
    ffmpeg_path: str,
) -> Path:
    if not decision.needs_ffmpeg:
        return input_path

    tmp_output = output_path.with_suffix(".preparing" + decision.output_ext)
    cmd = [
        ffmpeg_path,
        "-y",
        "-i",
        str(input_path),
        *decision.ffmpeg_args,
        str(tmp_output),
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if proc.returncode != 0 or not tmp_output.exists():
        if tmp_output.exists():
            tmp_output.unlink(missing_ok=True)
        raise RuntimeError(f"FFmpeg preparation failed (code {proc.returncode}): {proc.stderr[-500:]}")

    tmp_output.replace(output_path)
    return output_path


def convert_srt_to_vtt(srt_path: Path, vtt_path: Path) -> Path:
    """Convert an SRT subtitle file into WebVTT format for native HTML5/iOS playback."""
    text = srt_path.read_text(encoding="utf-8-sig", errors="replace")
    # Replace SRT comma timestamps (00:01:02,500 --> 00:01:04,000) with WebVTT dots
    converted = re.sub(
        r"(\d{2}:\d{2}:\d{2}),(\d{3})",
        r"\1.\2",
        text.replace("\r\n", "\n"),
    )
    vtt_content = "WEBVTT\n\n" + converted.lstrip()
    vtt_path.write_text(vtt_content, encoding="utf-8")
    return vtt_path
