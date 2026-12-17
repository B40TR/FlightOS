from __future__ import annotations

import tempfile
import unittest
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

from flightos_desktop.deps import detect_dependencies
from flightos_desktop.downloader import build_yt_dlp_args, build_yt_dlp_format, validate_url
from flightos_desktop.media import (
    MediaProbeInfo,
    convert_srt_to_vtt,
    decide_preparation,
    parse_ffprobe_json,
)
from flightos_desktop.transfer import (
    LocalTransferServer,
    content_disposition,
    parse_byte_range,
    safe_resolve_under,
)


class TestDesktopDownloaderAndMedia(unittest.TestCase):
    def test_dependency_detection_returns_expected_keys(self) -> None:
        deps = detect_dependencies()
        self.assertEqual(set(deps.keys()), {"python", "yt-dlp", "ffmpeg", "ffprobe"})
        self.assertTrue(deps["python"].available)

    def test_validate_url(self) -> None:
        self.assertEqual(validate_url("  https://example.com/watch?v=1  "), "https://example.com/watch?v=1")
        with self.assertRaises(ValueError):
            validate_url("file:///etc/passwd")
        with self.assertRaises(ValueError):
            validate_url("not-a-url")

    def test_yt_dlp_format_and_args_safe_list(self) -> None:
        fmt = build_yt_dlp_format("1080p", "max_compatibility")
        self.assertIn("height<=1080", fmt)
        self.assertIn("avc1", fmt)

        args = build_yt_dlp_args(
            yt_dlp_path="yt-dlp",
            url="https://example.com/v?a=1&b=2",
            quality="720p",
            mode="max_compatibility",
            output_template="out/%(title)s.%(ext)s",
        )
        self.assertEqual(args[0], "yt-dlp")
        self.assertEqual(args[-1], "https://example.com/v?a=1&b=2")
        self.assertIn("--convert-subs", args)

    def test_ffprobe_parsing_and_smart_decisions(self) -> None:
        raw = {
            "format": {"format_name": "mov,mp4,m4a,3gp,3g2,mj2", "duration": "123.45", "size": "1048576"},
            "streams": [
                {"codec_type": "video", "codec_name": "h264", "width": 1920, "height": 1080, "pix_fmt": "yuv420p"},
                {"codec_type": "audio", "codec_name": "aac"},
            ],
        }
        info = parse_ffprobe_json(raw, Path("sample.mp4"))
        self.assertEqual(info.video_codec, "h264")
        self.assertEqual(info.audio_codec, "aac")
        self.assertEqual(info.width, 1920)

        # 1. Compatible MP4 -> Original (no transcoding)
        d1 = decide_preparation(info, "max_compatibility")
        self.assertEqual(d1.action, "Original")
        self.assertFalse(d1.needs_ffmpeg)

        # 2. Compatible streams in MKV -> Remuxed
        mkv_info = MediaProbeInfo(Path("a.mkv"), "matroska", 60.0, 5000, "h264", "aac", 1280, 720, "yuv420p")
        d2 = decide_preparation(mkv_info, "max_compatibility")
        self.assertEqual(d2.action, "Remuxed")
        self.assertTrue(d2.needs_ffmpeg)
        self.assertIn("copy", d2.ffmpeg_args)

        # 3. Compatible video + Opus audio -> Audio Transcoded only
        opus_info = MediaProbeInfo(Path("a.mp4"), "mp4", 60.0, 5000, "h264", "opus", 1280, 720, "yuv420p")
        d3 = decide_preparation(opus_info, "max_compatibility")
        self.assertEqual(d3.action, "Audio Transcoded")
        self.assertIn("-c:v", d3.ffmpeg_args)
        self.assertIn("copy", d3.ffmpeg_args)
        self.assertIn("aac", d3.ffmpeg_args)

        # 4. VP9 + Opus -> Fully Transcoded
        vp9_info = MediaProbeInfo(Path("a.webm"), "webm", 60.0, 5000, "vp9", "opus", 1920, 1080, "yuv420p")
        d4 = decide_preparation(vp9_info, "max_compatibility")
        self.assertEqual(d4.action, "Fully Transcoded")
        self.assertIn("libx264", d4.ffmpeg_args)

    def test_srt_to_vtt_conversion(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            srt = Path(tmp) / "test.srt"
            vtt = Path(tmp) / "test.vtt"
            srt.write_text("1\n00:00:01,250 --> 00:00:03,500\nHello FlightOS\n", encoding="utf-8")
            convert_srt_to_vtt(srt, vtt)
            out = vtt.read_text(encoding="utf-8")
            self.assertTrue(out.startswith("WEBVTT\n\n"))
            self.assertIn("00:00:01.250 --> 00:00:03.500", out)


class TestLocalTransferServer(unittest.TestCase):
    def test_parse_byte_range_and_traversal_protection(self) -> None:
        self.assertEqual(parse_byte_range("bytes=0-99", 1000), (0, 99))
        self.assertEqual(parse_byte_range("bytes=500-", 1000), (500, 999))
        self.assertEqual(parse_byte_range("bytes=-100", 1000), (900, 999))
        self.assertIsNone(parse_byte_range("bytes=1000-1200", 1000))
        self.assertIsNone(parse_byte_range("bytes=500-200", 1000))

        with tempfile.TemporaryDirectory() as tmp:
            base = Path(tmp)
            ok_file = base / "movie.mp4"
            ok_file.write_bytes(b"0123456789")
            self.assertEqual(safe_resolve_under(base, "movie.mp4"), ok_file.resolve())
            self.assertIsNone(safe_resolve_under(base, "../secret.txt"))
            self.assertIsNone(safe_resolve_under(base, "sub/movie.mp4"))
            self.assertIsNone(safe_resolve_under(base, "..\\secret.txt"))

    def test_http_range_requests_and_pairing_token(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            vdir = Path(tmp) / "Videos"
            sdir = Path(tmp) / "Subtitles"
            vdir.mkdir()
            sdir.mkdir()
            payload = b"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789"
            (vdir / "clip.mp4").write_bytes(payload)

            srv = LocalTransferServer(vdir, sdir, port=0)
            srv.start()
            actual_port = srv._httpd.server_address[1]  # type: ignore[union-attr]
            token = srv.token
            try:
                # 1. Missing token -> 401
                with self.assertRaises(urllib.error.HTTPError) as ctx:
                    urllib.request.urlopen(f"http://127.0.0.1:{actual_port}/download/clip.mp4")
                self.assertEqual(ctx.exception.code, 401)

                # 2. Valid token + Range request -> 206 Partial Content
                req = urllib.request.Request(
                    f"http://127.0.0.1:{actual_port}/download/clip.mp4?token={token}",
                    headers={"Range": "bytes=5-14"},
                )
                with urllib.request.urlopen(req) as resp:
                    self.assertEqual(resp.status, 206)
                    self.assertEqual(resp.headers.get("Accept-Ranges"), "bytes")
                    self.assertEqual(resp.headers.get("Content-Range"), f"bytes 5-14/{len(payload)}")
                    self.assertEqual(resp.headers.get("Content-Length"), "10")
                    self.assertEqual(resp.read(), payload[5:15])

                # 3. Unsatisfiable range -> 416
                req_bad = urllib.request.Request(
                    f"http://127.0.0.1:{actual_port}/download/clip.mp4?token={token}",
                    headers={"Range": "bytes=999-1000"},
                )
                with self.assertRaises(urllib.error.HTTPError) as ctx416:
                    urllib.request.urlopen(req_bad)
                self.assertEqual(ctx416.exception.code, 416)

                # 4. Directory traversal -> 404
                with self.assertRaises(urllib.error.HTTPError) as ctx404:
                    urllib.request.urlopen(
                        f"http://127.0.0.1:{actual_port}/download/..%2Fsecret.txt?token={token}"
                    )
                self.assertEqual(ctx404.exception.code, 404)
            finally:
                srv.stop()

    def test_vietnamese_file_names_download(self) -> None:
        # Regression: Đ/ạ/ư/ố in a name made http.server raise UnicodeEncodeError and drop the
        # connection; à/ô arrived as mojibake. Names from YouTube are often Vietnamese.
        names = ["Đường bay đêm - Tập 1.mp4", "Phim hoạt hình ư ố.mp4", "Café à ô.mp4"]
        with tempfile.TemporaryDirectory() as tmp:
            vdir = Path(tmp) / "Videos"
            sdir = Path(tmp) / "Subtitles"
            vdir.mkdir()
            sdir.mkdir()
            for i, n in enumerate(names):
                (vdir / n).write_bytes(bytes([i]) * 100)
            srv = LocalTransferServer(vdir, sdir, port=0)
            srv.start()
            port = srv._httpd.server_address[1]  # type: ignore[union-attr]
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/?token={srv.token}") as resp:
                    page = resp.read().decode("utf-8")
                for i, n in enumerate(names):
                    self.assertIn(n, page)
                    url = f"http://127.0.0.1:{port}/download/{urllib.parse.quote(n)}?token={srv.token}"
                    with urllib.request.urlopen(url) as resp:
                        self.assertEqual(resp.read(), bytes([i]) * 100)
                        disp = resp.headers.get("Content-Disposition")
                    self.assertIn("filename*=UTF-8''" + urllib.parse.quote(n, safe=""), disp)
                    disp.encode("ascii")  # header itself is pure ASCII
            finally:
                srv.stop()

    def test_content_disposition_fallback(self) -> None:
        self.assertEqual(
            content_disposition("Đi đâu.mp4"),
            "attachment; filename=\"Di dau.mp4\"; filename*=UTF-8''%C4%90i%20%C4%91%C3%A2u.mp4",
        )
        self.assertIn('filename="a_b.mp4"', content_disposition('a"b.mp4'))
        self.assertIn('filename="download.mp4"', content_disposition("文字.mp4"))


if __name__ == "__main__":
    unittest.main()
