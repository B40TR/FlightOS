from __future__ import annotations

import html
import ipaddress
import mimetypes
import re
import secrets
import socket
import threading
import unicodedata
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, quote, unquote, urlparse

CHUNK_SIZE = 256 * 1024  # 256 KB streaming chunks for multi-GB files
RANGE_RE = re.compile(r"^bytes=(\d*)-(\d*)$")


def detect_lan_ip() -> str:
    """Best-effort detection of the laptop's local Wi-Fi/LAN IPv4 address."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("192.0.2.1", 80))
            ip = s.getsockname()[0]
            if ip and not ip.startswith("127."):
                return ip
    except OSError:
        pass
    try:
        hostname = socket.gethostname()
        for addr in socket.gethostbyname_ex(hostname)[2]:
            if not addr.startswith("127."):
                return addr
    except OSError:
        pass
    return "127.0.0.1"


def is_private_or_loopback(client_ip: str) -> bool:
    try:
        addr = ipaddress.ip_address(client_ip)
        return addr.is_private or addr.is_loopback or addr.is_link_local
    except ValueError:
        return False


def safe_resolve_under(base_dir: Path, requested_name: str) -> Path | None:
    """Prevent directory traversal: only allow direct files inside base_dir."""
    if not requested_name or "/" in requested_name or "\\" in requested_name or ".." in requested_name:
        return None
    base_resolved = base_dir.resolve()
    candidate = (base_resolved / requested_name).resolve()
    try:
        candidate.relative_to(base_resolved)
    except ValueError:
        return None
    if not candidate.is_file():
        return None
    return candidate


def content_disposition(file_name: str) -> str:
    """Build an attachment header that survives non-ASCII (e.g. Vietnamese) names.

    http.server encodes header values as Latin-1, so a raw name with Đ/ạ/ư/ố raised
    UnicodeEncodeError and dropped the connection, and Latin-1 letters like à/ô reached
    Safari as mojibake. RFC 6266: an ASCII `filename` fallback plus `filename*` in UTF-8.
    """
    name = "".join(ch for ch in file_name if unicodedata.category(ch)[0] != "C")
    ascii_name = unicodedata.normalize("NFKD", name.replace("Đ", "D").replace("đ", "d"))
    ascii_name = ascii_name.encode("ascii", "ignore").decode("ascii")
    ascii_name = re.sub(r'[^A-Za-z0-9 ._()\[\]-]', "_", ascii_name).strip()
    if not ascii_name.rsplit(".", 1)[0].strip(" ._"):
        ascii_name = "download" + Path(name).suffix.encode("ascii", "ignore").decode("ascii")
    return f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quote(name, safe='')}"


def parse_byte_range(range_header: str, file_size: int) -> tuple[int, int] | None:
    """
    Parse a single HTTP Range header (`bytes=start-end`).
    Returns (start, end) inclusive, or None if invalid/unsatisfiable.
    """
    if file_size <= 0:
        return None
    m = RANGE_RE.match(range_header.strip())
    if not m:
        return None
    start_s, end_s = m.group(1), m.group(2)
    if start_s == "" and end_s == "":
        return None
    if start_s == "":
        # Suffix byte range: last N bytes
        suffix = int(end_s)
        if suffix <= 0:
            return None
        start = max(0, file_size - suffix)
        end = file_size - 1
        return (start, end)
    start = int(start_s)
    end = int(end_s) if end_s != "" else file_size - 1
    if start >= file_size or start > end:
        return None
    end = min(end, file_size - 1)
    return (start, end)


def generate_qr_svg(data: str) -> str:
    """Generate an inline SVG QR code using segno if installed, else clean fallback."""
    try:
        import io
        import segno  # type: ignore

        buf = io.BytesIO()
        qr = segno.make(data, error="m")
        qr.svg(buf, scale=5, border=1, dark="#0B0D12", light="#F2EFE8")
        return buf.getvalue().decode("utf-8")
    except Exception:
        return f'<div style="padding:12px;border:1px dashed #FFB347;border-radius:8px;font-size:12px;color:#0B0D12;">Cài <code>segno</code> qua SETUP_FLIGHTOS.bat để hiện mã QR.<br>URL: {html.escape(data)}</div>'


class LocalTransferServer:
    def __init__(
        self,
        videos_dir: Path,
        subtitles_dir: Path,
        port: int = 8766,
        games_packages_dir: Path | None = None,
    ) -> None:
        self.videos_dir = videos_dir.resolve()
        self.subtitles_dir = subtitles_dir.resolve()
        self.games_packages_dir = games_packages_dir.resolve() if games_packages_dir else None
        self.port = port
        self.token = secrets.token_urlsafe(12)
        self._httpd: ThreadingHTTPServer | None = None
        self._thread: threading.Thread | None = None
        self.active_transfers: dict[str, dict] = {}
        self.completed_files: set[str] = set()
        self._lock = threading.Lock()

    @property
    def running(self) -> bool:
        return self._httpd is not None

    def get_connection_url(self) -> str:
        ip = detect_lan_ip()
        return f"http://{ip}:{self.port}/?token={self.token}"

    def start(self) -> str:
        if self._httpd is not None:
            return self.get_connection_url()

        self.token = secrets.token_urlsafe(12)
        parent = self

        class TransferHandler(BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def log_message(self, format: str, *args) -> None:  # noqa: A002
                return

            def _check_access(self) -> bool:
                client_ip = self.client_address[0]
                if not is_private_or_loopback(client_ip):
                    self.send_error(HTTPStatus.FORBIDDEN, "Local network access only")
                    return False
                parsed = urlparse(self.path)
                qs = parse_qs(parsed.query)
                supplied = (qs.get("token") or [""])[0] or self.headers.get("X-FlightOS-Token", "")
                if not secrets.compare_digest(supplied, parent.token):
                    self.send_error(HTTPStatus.UNAUTHORIZED, "Invalid or missing pairing token")
                    return False
                return True

            def do_GET(self) -> None:  # noqa: N802
                if not self._check_access():
                    return
                parsed = urlparse(self.path)
                if parsed.path in {"/", ""}:
                    self._serve_index()
                    return
                if parsed.path.startswith("/download/"):
                    raw_name = unquote(parsed.path[len("/download/") :])
                    target = safe_resolve_under(parent.videos_dir, raw_name)
                    if not target:
                        self.send_error(HTTPStatus.NOT_FOUND, "Video not found")
                        return
                    self._serve_file_with_ranges(target, download=True)
                    return
                if parsed.path.startswith("/subtitle/"):
                    raw_name = unquote(parsed.path[len("/subtitle/") :])
                    target = safe_resolve_under(parent.subtitles_dir, raw_name)
                    if not target:
                        self.send_error(HTTPStatus.NOT_FOUND, "Subtitle not found")
                        return
                    self._serve_file_with_ranges(target, download=True)
                    return
                if parsed.path.startswith("/download-game/") and parent.games_packages_dir:
                    raw_name = unquote(parsed.path[len("/download-game/") :])
                    target = safe_resolve_under(parent.games_packages_dir, raw_name)
                    if not target:
                        self.send_error(HTTPStatus.NOT_FOUND, "Game package not found")
                        return
                    self._serve_file_with_ranges(target, download=True)
                    return
                self.send_error(HTTPStatus.NOT_FOUND, "Not found")

            def _serve_index(self) -> None:
                files = sorted(
                    [p for p in parent.videos_dir.iterdir() if p.is_file() and not p.name.startswith(".")],
                    key=lambda p: p.stat().st_mtime,
                    reverse=True,
                )
                rows = []
                for f in files:
                    size_mb = f.stat().st_size / (1024 * 1024)
                    href = f"/download/{quote(f.name)}?token={quote(parent.token)}"
                    rows.append(
                        f"""
                        <div class="item">
                          <div class="meta">
                            <div class="name">{html.escape(f.name)}</div>
                            <div class="sub">{size_mb:.1f} MB</div>
                          </div>
                          <a class="btn" href="{href}" download>Download</a>
                        </div>
                        """
                    )
                body_items = "\n".join(rows) if rows else '<p class="muted">Chưa có video nào trong FlightOS Media/Videos.</p>'

                game_rows = []
                if parent.games_packages_dir and parent.games_packages_dir.exists():
                    game_files = sorted(
                        [p for p in parent.games_packages_dir.glob("*.flightgame") if p.is_file()],
                        key=lambda p: p.stat().st_mtime,
                        reverse=True,
                    )
                    for gf in game_files:
                        size_kb = gf.stat().st_size / 1024
                        size_lbl = f"{size_kb/1024:.1f} MB" if size_kb >= 1024 else f"{size_kb:.0f} KB"
                        ghref = f"/download-game/{quote(gf.name)}?token={quote(parent.token)}"
                        game_rows.append(
                            f"""
                            <div class="item">
                              <div class="meta">
                                <div class="name">{html.escape(gf.name)}</div>
                                <div class="sub">{size_lbl} · Gói game FlightOS (.flightgame)</div>
                              </div>
                              <a class="btn" style="background:#FFB347" href="{ghref}" download>Tải game</a>
                            </div>
                            """
                        )
                games_section = (
                    f'<h2 style="font-size:1rem;margin:20px 0 8px;color:#FFB347;">Games (.flightgame)</h2>'
                    + "\n".join(game_rows)
                    if game_rows
                    else ""
                )

                page = f"""<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<title>FlightOS Local Wi-Fi Transfer</title>
<style>
  body {{ margin:0; padding:18px; background:#0B0D12; color:#F2EFE8; font-family:-apple-system,BlinkMacSystemFont,sans-serif; }}
  h1 {{ font-size:1.2rem; margin:0 0 6px; }}
  .muted {{ color:#A3A8B5; font-size:0.86rem; margin:0 0 16px; }}
  .item {{ display:flex; align-items:center; justify-content:space-between; gap:12px; padding:12px; background:#151922; border:1px solid #262C39; border-radius:12px; margin-bottom:10px; }}
  .meta {{ min-width:0; flex:1; }}
  .name {{ font-weight:600; font-size:0.9rem; word-break:break-word; }}
  .sub {{ font-size:0.78rem; color:#A3A8B5; margin-top:3px; }}
  .btn {{ background:#6FC3FF; color:#0B0D12; text-decoration:none; font-weight:700; padding:9px 14px; border-radius:10px; font-size:0.85rem; white-space:nowrap; }}
</style>
</head>
<body>
  <h1>FlightOS — Chuyển qua Wi-Fi</h1>
  <p class="muted">Tải tệp vào ứng dụng Tệp (Tải về) trên iPhone, sau đó mở FlightOS Mobile để nhập Video hoặc cài đặt Game offline.</p>
  <h2 style="font-size:1rem;margin:12px 0 8px;color:#6FC3FF;">Video</h2>
  {body_items}
  {games_section}
</body>
</html>"""
                encoded = page.encode("utf-8")
                self.send_response(HTTPStatus.OK)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(encoded)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(encoded)

            def _serve_file_with_ranges(self, file_path: Path, download: bool) -> None:
                file_size = file_path.stat().st_size
                ctype, _ = mimetypes.guess_type(str(file_path))
                if file_path.suffix.lower() == ".mp4":
                    ctype = "video/mp4"
                elif file_path.suffix.lower() == ".vtt":
                    ctype = "text/vtt; charset=utf-8"
                elif not ctype:
                    ctype = "application/octet-stream"

                range_hdr = self.headers.get("Range")
                start = 0
                end = file_size - 1
                status = HTTPStatus.OK

                if range_hdr:
                    parsed_range = parse_byte_range(range_hdr, file_size)
                    if parsed_range is None:
                        self.send_response(HTTPStatus.REQUESTED_RANGE_NOT_SATISFIABLE)
                        self.send_header("Content-Range", f"bytes */{file_size}")
                        self.send_header("Content-Length", "0")
                        self.end_headers()
                        return
                    start, end = parsed_range
                    status = HTTPStatus.PARTIAL_CONTENT

                content_len = (end - start + 1) if file_size > 0 else 0
                self.send_response(status)
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Content-Length", str(content_len))
                if status == HTTPStatus.PARTIAL_CONTENT:
                    self.send_header("Content-Range", f"bytes {start}-{end}/{file_size}")
                if download:
                    self.send_header("Content-Disposition", content_disposition(file_path.name))
                self.end_headers()

                transfer_id = f"{file_path.name}:{self.client_address[0]}"
                sent = 0
                try:
                    with file_path.open("rb") as fh:
                        fh.seek(start)
                        remaining = content_len
                        while remaining > 0:
                            chunk = fh.read(min(CHUNK_SIZE, remaining))
                            if not chunk:
                                break
                            self.wfile.write(chunk)
                            sent += len(chunk)
                            remaining -= len(chunk)
                            with parent._lock:
                                parent.active_transfers[transfer_id] = {
                                    "file": file_path.name,
                                    "client": self.client_address[0],
                                    "sentBytes": sent,
                                    "totalBytes": content_len,
                                }
                    # Only mark as received/sent when the full file byte range was delivered
                    if sent >= file_size and start == 0:
                        with parent._lock:
                            parent.completed_files.add(file_path.name)
                except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
                    pass
                finally:
                    with parent._lock:
                        parent.active_transfers.pop(transfer_id, None)

        self._httpd = ThreadingHTTPServer(("0.0.0.0", self.port), TransferHandler)
        self._thread = threading.Thread(target=self._httpd.serve_forever, daemon=True)
        self._thread.start()
        return self.get_connection_url()

    def stop(self) -> None:
        if self._httpd is not None:
            self._httpd.shutdown()
            self._httpd.server_close()
            self._httpd = None
            self._thread = None
