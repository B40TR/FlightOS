from __future__ import annotations

import base64
import hmac
import json
import mimetypes
import os
import secrets
import shutil
import subprocess
import sys
import webbrowser
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

from .config import DesktopConfig, default_config
from .deps import detect_dependencies
from .downloader import DownloadManager
from .games import DesktopGameManager
from .media import decide_preparation, execute_preparation, probe_media
from .transfer import LocalTransferServer, generate_qr_svg, safe_resolve_under
from .ui_html import render_dashboard_html


MAX_JSON_BODY = 300 * 1024 * 1024  # game uploads arrive as base64 JSON


def allowed_hosts(port: int) -> set[str]:
    return {f"127.0.0.1:{port}", f"localhost:{port}"}


def check_request_origin(headers, method: str, path: str, port: int, api_token: str) -> str | None:
    """Return None if the request may proceed, else a short reason for a 403.

    Defends the dashboard API against other web pages in the user's browser:
    - Host must be 127.0.0.1/localhost with our port (blocks DNS rebinding).
    - Origin, when present, must be the dashboard itself (blocks cross-site POSTs).
    - Sec-Fetch-Site, when present, must not be cross-site/same-site.
    - Every POST and /api/state need the per-run token from the dashboard page,
      and POSTs must be JSON (a cross-site form or no-cors fetch cannot set either).
    """
    host = (headers.get("Host") or "").strip().lower()
    if host not in allowed_hosts(port):
        return "Bad Host header"

    origin = headers.get("Origin")
    if origin is not None and origin not in {f"http://{h}" for h in allowed_hosts(port)}:
        # Sandboxed game preview iframes send Origin: null for their own asset GETs.
        if not (method == "GET" and origin == "null" and path.startswith("/api/game-preview/")):
            return "Cross-origin request refused"

    # Assets requested by the sandboxed (opaque-origin) game preview count as cross-site.
    site = (headers.get("Sec-Fetch-Site") or "").lower()
    is_preview_asset = method == "GET" and path.startswith("/api/game-preview/")
    if site in {"cross-site", "same-site"} and not is_preview_asset:
        return "Cross-site request refused"

    needs_token = method != "GET" or path == "/api/state"
    if needs_token:
        given = headers.get("X-FlightOS-Token") or ""
        if not given or not hmac.compare_digest(given, api_token):
            return "Missing or wrong API token"
    if method == "POST":
        ctype = (headers.get("Content-Type") or "").split(";")[0].strip().lower()
        if ctype != "application/json":
            return "POST body must be application/json"
    return None


def create_desktop_server(cfg: DesktopConfig) -> tuple[ThreadingHTTPServer, DownloadManager, LocalTransferServer]:
    api_token = secrets.token_urlsafe(24)
    manager = DownloadManager(cfg)
    game_manager = DesktopGameManager(cfg)
    transfer = LocalTransferServer(
        cfg.videos_dir,
        cfg.subtitles_dir,
        port=cfg.transfer_port,
        games_packages_dir=cfg.games_packages_dir,
    )

    class DesktopHandler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, format: str, *args) -> None:  # noqa: A002
            return

        def _send_json(self, payload: dict | list, status: HTTPStatus = HTTPStatus.OK) -> None:
            raw = json.dumps(payload).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(raw)

        def _read_json(self) -> dict:
            length = int(self.headers.get("Content-Length") or "0")
            if length > MAX_JSON_BODY:
                raise ValueError("Request body too large")
            body = self.rfile.read(length) if length > 0 else b"{}"
            data = json.loads(body.decode("utf-8"))
            if not isinstance(data, dict):
                raise ValueError("JSON body must be an object")
            return data

        def _refuse(self, method: str, path: str) -> bool:
            reason = check_request_origin(self.headers, method, path, cfg.desktop_port, api_token)
            if reason is None:
                return False
            raw = json.dumps({"error": reason}).encode("utf-8")
            self.send_response(HTTPStatus.FORBIDDEN)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(raw)
            self.close_connection = True
            return True

        def end_headers(self) -> None:
            # Only the dashboard itself may frame our pages (game preview); blocks clickjacking.
            self.send_header("X-Frame-Options", "SAMEORIGIN")
            super().end_headers()

        def do_GET(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            if self._refuse("GET", parsed.path):
                return
            if parsed.path in {"/", "/index.html"}:
                html_bytes = render_dashboard_html(cfg, api_token).encode("utf-8")
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(html_bytes)))
                self.end_headers()
                self.wfile.write(html_bytes)
                return

            if parsed.path.startswith("/api/preview/"):
                raw_name = unquote(parsed.path[len("/api/preview/"):])
                target = safe_resolve_under(cfg.videos_dir, raw_name)
                if not target:
                    self.send_error(HTTPStatus.NOT_FOUND, "Video not found")
                    return
                size = target.stat().st_size
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "video/mp4")
                self.send_header("Content-Length", str(size))
                self.send_header("Accept-Ranges", "none")
                self.end_headers()
                with target.open("rb") as fh:
                    while True:
                        chunk = fh.read(256 * 1024)
                        if not chunk:
                            break
                        try:
                            self.wfile.write(chunk)
                        except (BrokenPipeError, ConnectionResetError):
                            break
                return

            if parsed.path.startswith("/api/game-preview/"):
                rest = unquote(parsed.path[len("/api/game-preview/") :])
                parts = rest.split("/", 1)
                if len(parts) != 2:
                    self.send_error(HTTPStatus.NOT_FOUND, "Invalid game preview path")
                    return
                gid, rel = parts[0], parts[1]
                target = game_manager.resolve_preview_file(gid, rel)
                if not target:
                    self.send_error(HTTPStatus.NOT_FOUND, "Game asset not found")
                    return
                ctype, _ = mimetypes.guess_type(str(target))
                if target.suffix.lower() == ".wasm":
                    ctype = "application/wasm"
                elif target.suffix.lower() in {".js", ".mjs"}:
                    ctype = "application/javascript; charset=utf-8"
                elif not ctype:
                    ctype = "application/octet-stream"
                raw = target.read_bytes()
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(raw)))
                if self.headers.get("Origin") == "null":
                    # Only the sandboxed preview iframe (opaque origin) needs CORS here.
                    self.send_header("Access-Control-Allow-Origin", "null")
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(raw)
                return

            if parsed.path == "/api/state":
                deps = detect_dependencies()
                active_names = {t["file"] for t in transfer.active_transfers.values()}
                videos = []
                for p in sorted(cfg.videos_dir.iterdir(), key=lambda x: x.stat().st_mtime, reverse=True):
                    if not p.is_file() or p.name.startswith("."):
                        continue
                    meta_path = cfg.metadata_dir / f"{p.stem}.flightos.json"
                    meta = {}
                    if meta_path.exists():
                        try:
                            meta = json.loads(meta_path.read_text(encoding="utf-8"))
                        except Exception:
                            meta = {}
                    if p.name in active_names:
                        t_state = "Đang gửi"
                    elif p.name in transfer.completed_files:
                        t_state = "Đã gửi qua Wi-Fi"
                    else:
                        t_state = "Sẵn sàng gửi"
                    videos.append(
                        {
                            "fileName": p.name,
                            "title": meta.get("title") or p.stem,
                            "sizeBytes": p.stat().st_size,
                            "prepResult": meta.get("prepResult") or "Tệp cục bộ",
                            "transferState": t_state,
                            "addedAt": meta.get("addedAt") or p.stat().st_mtime,
                        }
                    )

                transfer_url = transfer.get_connection_url() if transfer.running else None
                games_list = game_manager.list_games()
                for g in games_list:
                    pkg_name = g["packageFile"]
                    if pkg_name in active_names:
                        g["transferState"] = "Đang gửi"
                    elif pkg_name in transfer.completed_files:
                        g["transferState"] = "Đã gửi qua Wi-Fi (chờ cài trên iPhone)"
                    else:
                        g["transferState"] = "Sẵn sàng gửi"
                self._send_json(
                    {
                        "mediaRoot": str(cfg.media_root),
                        "deps": {k: vars(v) for k, v in deps.items()},
                        "jobs": manager.list_jobs(),
                        "library": videos,
                        "games": games_list,
                        "transfer": {
                            "running": transfer.running,
                            "url": transfer_url,
                            "qrSvg": generate_qr_svg(transfer_url) if transfer_url else "",
                            "active": list(transfer.active_transfers.values()),
                        },
                    }
                )
                return

            self.send_error(HTTPStatus.NOT_FOUND, "Not found")

        def do_POST(self) -> None:  # noqa: N802
            parsed = urlparse(self.path)
            if self._refuse("POST", parsed.path):
                return
            try:
                data = self._read_json()
            except Exception as exc:
                self._send_json({"error": f"Invalid JSON: {exc}"}, HTTPStatus.BAD_REQUEST)
                return

            if parsed.path == "/api/download":
                raw_urls = data.get("urls") or []
                if isinstance(raw_urls, str):
                    raw_urls = [line for line in raw_urls.splitlines() if line.strip()]
                quality = data.get("quality") or "1080p"
                mode = data.get("mode") or "max_compatibility"
                try:
                    jobs = manager.enqueue(raw_urls, quality=quality, compatibility_mode=mode)
                    self._send_json({"queued": [j.to_dict() for j in jobs]})
                except ValueError as exc:
                    self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return

            if parsed.path == "/api/job/cancel":
                ok = manager.cancel_job(str(data.get("id") or ""))
                self._send_json({"ok": ok})
                return

            if parsed.path == "/api/job/retry":
                job = manager.retry_job(str(data.get("id") or ""))
                self._send_json({"ok": job is not None})
                return

            if parsed.path == "/api/transfer/toggle":
                if transfer.running:
                    transfer.stop()
                else:
                    transfer.start()
                url = transfer.get_connection_url() if transfer.running else None
                self._send_json(
                    {
                        "running": transfer.running,
                        "url": url,
                        "qrSvg": generate_qr_svg(url) if url else "",
                    }
                )
                return

            if parsed.path == "/api/library/open-folder":
                target = cfg.exports_dir if data.get("folder") == "exports" else cfg.videos_dir
                try:
                    if os.name == "nt":
                        os.startfile(str(target))  # type: ignore[attr-defined]
                    else:
                        subprocess.Popen(["xdg-open", str(target)])
                    self._send_json({"ok": True, "path": str(target)})
                except Exception as exc:
                    self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)
                return

            if parsed.path == "/api/library/export-usb":
                names = data.get("files") or []
                exported: list[str] = []
                for name in names:
                    src = safe_resolve_under(cfg.videos_dir, str(name))
                    if not src:
                        continue
                    dest = cfg.exports_dir / src.name
                    if not dest.exists() or dest.stat().st_size != src.stat().st_size:
                        shutil.copy2(src, dest)
                    # Also copy matching .vtt subtitles if any
                    for sub in cfg.subtitles_dir.glob(f"{src.stem}*.vtt"):
                        sub_dest = cfg.exports_dir / sub.name
                        if not sub_dest.exists():
                            shutil.copy2(sub, sub_dest)
                    exported.append(src.name)
                self._send_json({"exported": exported, "exportsDir": str(cfg.exports_dir)})
                return

            if parsed.path == "/api/library/prepare":
                name = str(data.get("fileName") or "")
                mode = data.get("mode") or "max_compatibility"
                src = safe_resolve_under(cfg.videos_dir, name)
                if not src:
                    self._send_json({"error": "File not found"}, HTTPStatus.NOT_FOUND)
                    return
                deps = detect_dependencies()
                if not deps["ffprobe"].path or not deps["ffmpeg"].path:
                    self._send_json({"error": "FFmpeg/FFprobe not installed"}, HTTPStatus.BAD_REQUEST)
                    return
                try:
                    info = probe_media(src, deps["ffprobe"].path)
                    decision = decide_preparation(info, mode)
                    out_file = src
                    if decision.needs_ffmpeg:
                        dest = cfg.videos_dir / f"{src.stem}_iphone{decision.output_ext}"
                        out_file = execute_preparation(src, dest, decision, deps["ffmpeg"].path)
                    self._send_json(
                        {
                            "action": decision.action,
                            "reason": decision.reason,
                            "outputFile": out_file.name,
                        }
                    )
                except Exception as exc:
                    self._send_json({"error": str(exc)}, HTTPStatus.INTERNAL_SERVER_ERROR)
                return

            if parsed.path == "/api/library/delete":
                name = str(data.get("fileName") or "")
                src = safe_resolve_under(cfg.videos_dir, name)
                if not src:
                    self._send_json({"error": "File not found"}, HTTPStatus.NOT_FOUND)
                    return
                src.unlink(missing_ok=True)
                self._send_json({"ok": True})
                return

            if parsed.path == "/api/games/import-folder":
                folder = Path(str(data.get("folderPath") or "").strip())
                try:
                    info = game_manager.import_folder(folder)
                    self._send_json({"ok": True, "game": info})
                except Exception as exc:
                    self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return

            if parsed.path == "/api/games/import-upload":
                filename = str(data.get("fileName") or "")
                b64 = str(data.get("contentBase64") or "")
                try:
                    raw = base64.b64decode(b64)
                    info = game_manager.import_archive_bytes(filename, raw)
                    self._send_json({"ok": True, "game": info})
                except Exception as exc:
                    self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return

            if parsed.path == "/api/games/edit":
                gid = str(data.get("id") or "")
                try:
                    updated = game_manager.update_metadata(gid, data)
                    self._send_json({"ok": True, "game": updated})
                except Exception as exc:
                    self._send_json({"error": str(exc)}, HTTPStatus.BAD_REQUEST)
                return

            if parsed.path == "/api/games/delete":
                gid = str(data.get("id") or "")
                ok = game_manager.delete_game(gid)
                self._send_json({"ok": ok})
                return

            if parsed.path == "/api/games/export-usb":
                pkg_files = data.get("files") or []
                exported: list[str] = []
                for name in pkg_files:
                    src = safe_resolve_under(cfg.games_packages_dir, str(name))
                    if not src:
                        continue
                    dest = cfg.exports_dir / src.name
                    shutil.copy2(src, dest)
                    exported.append(src.name)
                self._send_json({"exported": exported, "exportsDir": str(cfg.exports_dir)})
                return

            self.send_error(HTTPStatus.NOT_FOUND, "Not found")

        def do_PUT(self) -> None:  # noqa: N802
            self._refuse("PUT", urlparse(self.path).path) or self.send_error(HTTPStatus.METHOD_NOT_ALLOWED)

        do_DELETE = do_PUT
        do_PATCH = do_PUT
        do_OPTIONS = do_PUT

    httpd = ThreadingHTTPServer((cfg.desktop_host, cfg.desktop_port), DesktopHandler)
    httpd.api_token = api_token  # type: ignore[attr-defined]  # for tests
    return httpd, manager, transfer


def main() -> None:
    cfg = default_config()
    httpd, _, transfer = create_desktop_server(cfg)
    url = f"http://{cfg.desktop_host}:{cfg.desktop_port}/"
    print(f"FlightOS Desktop running at {url}")
    print(f"Media library folder: {cfg.media_root}")
    if "--no-browser" not in sys.argv:
        webbrowser.open(url)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down FlightOS Desktop...")
    finally:
        transfer.stop()
        httpd.server_close()


if __name__ == "__main__":
    main()
