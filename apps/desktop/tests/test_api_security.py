"""The dashboard API (127.0.0.1:8765) must only obey the dashboard page itself.

Before this fix any web page open in the user's browser could POST to it (delete
videos, start the Wi-Fi server, import any folder) and, via DNS rebinding, read
/api/state including the Wi-Fi pairing code.
"""
from __future__ import annotations

import dataclasses
import json
import socket
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from flightos_desktop.config import default_config
from flightos_desktop.server import check_request_origin, create_desktop_server


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class _Headers(dict):
    """Plain dict standing in for request headers; a None value means the header is absent."""

    def get(self, key, default=None):
        value = super().get(key, default)
        return default if value is None else value


class TestCheckRequestOrigin(unittest.TestCase):
    PORT = 8765
    TOKEN = "secret-token"

    def check(self, headers: dict, method: str = "POST", path: str = "/api/library/delete"):
        base = _Headers({"Host": f"127.0.0.1:{self.PORT}"})
        base.update(headers)
        return check_request_origin(base, method, path, self.PORT, self.TOKEN)

    def ok_post(self) -> dict:
        return {
            "Origin": f"http://127.0.0.1:{self.PORT}",
            "Content-Type": "application/json",
            "X-FlightOS-Token": self.TOKEN,
            "Sec-Fetch-Site": "same-origin",
        }

    def test_dashboard_requests_pass(self) -> None:
        self.assertIsNone(self.check(self.ok_post()))
        self.assertIsNone(self.check({**self.ok_post(), "Host": f"localhost:{self.PORT}", "Origin": f"http://localhost:{self.PORT}"}))
        self.assertIsNone(self.check({}, "GET", "/"))
        self.assertIsNone(self.check({"X-FlightOS-Token": self.TOKEN}, "GET", "/api/state"))

    def test_dns_rebinding_host_refused(self) -> None:
        self.assertIsNotNone(self.check({"Host": f"evil.example:{self.PORT}"}, "GET", "/"))
        self.assertIsNotNone(self.check({**self.ok_post(), "Host": f"attacker.test:{self.PORT}"}))
        self.assertIsNotNone(self.check({"Host": "127.0.0.1:9999"}, "GET", "/"))

    def test_cross_site_post_refused(self) -> None:
        self.assertIsNotNone(self.check({**self.ok_post(), "Origin": "https://evil.example"}))
        self.assertIsNotNone(self.check({**self.ok_post(), "Sec-Fetch-Site": "cross-site", "Origin": None}))
        # Simple (no-preflight) cross-site requests cannot add the token or a JSON content type
        self.assertIsNotNone(self.check({**self.ok_post(), "X-FlightOS-Token": None}))
        self.assertIsNotNone(self.check({**self.ok_post(), "X-FlightOS-Token": "wrong"}))
        self.assertIsNotNone(self.check({**self.ok_post(), "Content-Type": "text/plain"}))

    def test_state_needs_token(self) -> None:
        self.assertIsNotNone(self.check({}, "GET", "/api/state"))

    def test_sandboxed_game_preview_assets_allowed(self) -> None:
        self.assertIsNone(self.check({"Origin": "null", "Sec-Fetch-Site": "cross-site"}, "GET", "/api/game-preview/g/js/a.js"))
        self.assertIsNotNone(self.check({"Origin": "null"}, "GET", "/api/state"))


class TestDesktopServerOverHttp(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        port = _free_port()
        self.cfg = dataclasses.replace(default_config(Path(self.tmp.name)), desktop_port=port)
        self.httpd, _, self.transfer = create_desktop_server(self.cfg)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{port}"
        self.token = self.httpd.api_token  # type: ignore[attr-defined]
        self.victim = self.cfg.videos_dir / "keep.mp4"
        self.victim.write_bytes(b"video")

    def tearDown(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        self.transfer.stop()
        self.tmp.cleanup()

    def request(self, path: str, body: dict | None = None, headers: dict | None = None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, headers=headers or {}, method="POST" if data is not None else "GET")
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return resp.status, resp.read()
        except urllib.error.HTTPError as err:
            return err.code, err.read()

    def test_cross_site_delete_is_refused(self) -> None:
        # What a malicious page's fetch(..., {mode:'no-cors'}) or <form> looks like
        status, _ = self.request(
            "/api/library/delete",
            {"fileName": "keep.mp4"},
            {"Content-Type": "text/plain", "Origin": "https://evil.example", "Sec-Fetch-Site": "cross-site"},
        )
        self.assertEqual(status, 403)
        self.assertTrue(self.victim.exists())

    def test_post_without_token_is_refused(self) -> None:
        status, _ = self.request("/api/transfer/toggle", {}, {"Content-Type": "application/json"})
        self.assertEqual(status, 403)
        self.assertFalse(self.transfer.running)

    def test_rebinding_host_cannot_read_state(self) -> None:
        status, body = self.request("/api/state", headers={"Host": f"rebind.attacker.test:{self.cfg.desktop_port}"})
        self.assertEqual(status, 403)
        self.assertNotIn(b"qrSvg", body)

    def test_dashboard_flow_still_works(self) -> None:
        status, page = self.request("/")
        self.assertEqual(status, 200)
        self.assertIn(f'const API_TOKEN = "{self.token}";'.encode(), page)

        auth = {"Content-Type": "application/json", "X-FlightOS-Token": self.token, "Origin": self.base}
        status, body = self.request("/api/state", headers={"X-FlightOS-Token": self.token})
        self.assertEqual(status, 200)
        self.assertIn("keep.mp4", [v["fileName"] for v in json.loads(body)["library"]])

        status, body = self.request("/api/library/delete", {"fileName": "keep.mp4"}, auth)
        self.assertEqual(status, 200)
        self.assertFalse(self.victim.exists())

    def test_game_preview_serves_files(self) -> None:
        # Regression: a local `import unquote` inside do_GET made every game preview crash.
        example = Path(__file__).resolve().parents[3] / "FlightOS-Game-Developer-Kit" / "example-game"
        auth = {"Content-Type": "application/json", "X-FlightOS-Token": self.token}
        status, body = self.request("/api/games/import-folder", {"folderPath": str(example)}, auth)
        self.assertEqual(status, 200, body)
        gid = json.loads(body)["game"]["id"]
        status, body = self.request(f"/api/game-preview/{gid}/index.html")
        self.assertEqual(status, 200)
        self.assertIn(b"flightos-sdk.js", body)


if __name__ == "__main__":
    unittest.main()
