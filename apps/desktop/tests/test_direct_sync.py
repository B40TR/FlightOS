"""Unit & security tests for FlightOS Direct Sync backend (STUN, pairing, sync endpoints, saves)."""
from __future__ import annotations

import dataclasses
import json
import socket
import struct
import tempfile
import threading
import unittest
import urllib.error
import urllib.request
from pathlib import Path

from flightos_desktop.config import default_config
from flightos_desktop.devices import BLOCK_HASH_SIZE, DeviceRegistry, compute_block_tree_hash
from flightos_desktop.server import create_desktop_server
from flightos_desktop.stun import (
    STUN_BINDING_REQUEST,
    STUN_BINDING_SUCCESS,
    STUN_MAGIC_COOKIE,
    LocalStunServer,
    build_stun_binding_response,
)


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class TestLocalStunServer(unittest.TestCase):
    def test_stun_accepts_private_and_rejects_public_ip(self) -> None:
        tx_id = b"123456789012"
        req = struct.pack("!HHI", STUN_BINDING_REQUEST, 0, STUN_MAGIC_COOKIE) + tx_id

        resp = build_stun_binding_response(req, "192.168.1.42", 54321)
        self.assertIsNotNone(resp)
        assert resp is not None
        msg_type, attr_len, magic = struct.unpack("!HHI", resp[:8])
        self.assertEqual(msg_type, STUN_BINDING_SUCCESS)
        self.assertEqual(magic, STUN_MAGIC_COOKIE)
        self.assertEqual(resp[8:20], tx_id)
        self.assertGreaterEqual(attr_len, 8)

        # Public internet IP must be refused
        self.assertIsNone(build_stun_binding_response(req, "8.8.8.8", 54321))

    def test_stun_udp_roundtrip_on_loopback(self) -> None:
        srv = LocalStunServer(port=0)
        port = srv.start()
        try:
            tx_id = b"abcdefghijkl"
            req = struct.pack("!HHI", STUN_BINDING_REQUEST, 0, STUN_MAGIC_COOKIE) + tx_id
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as cli:
                cli.settimeout(2.0)
                cli.sendto(req, ("127.0.0.1", port))
                data, _ = cli.recvfrom(1024)
            msg_type, _, magic = struct.unpack("!HHI", data[:8])
            self.assertEqual(msg_type, STUN_BINDING_SUCCESS)
            self.assertEqual(magic, STUN_MAGIC_COOKIE)
            self.assertEqual(data[8:20], tx_id)
        finally:
            srv.stop()


class TestDeviceRegistryAndSyncApi(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        port = _free_port()
        self.cfg = dataclasses.replace(default_config(Path(self.tmp.name)), desktop_port=port, stun_port=0)
        self.httpd, _, self.transfer = create_desktop_server(self.cfg)
        self.thread = threading.Thread(target=self.httpd.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{port}"
        self.token = self.httpd.api_token  # type: ignore[attr-defined]
        self.sample_video = self.cfg.videos_dir / "flight_clip.mp4"
        self.sample_video.write_bytes(b"FLIGHTOS-VIDEO-DATA-" * 1024)

    def tearDown(self) -> None:
        self.httpd.shutdown()
        self.httpd.server_close()
        stun_srv = getattr(self.httpd, "stun_server", None)
        if stun_srv is not None:
            stun_srv.stop()
        self.transfer.stop()
        self.tmp.cleanup()

    def request(self, path: str, body: dict | None = None, headers: dict | None = None):
        data = json.dumps(body).encode() if body is not None else None
        req = urllib.request.Request(
            self.base + path,
            data=data,
            headers=headers or {},
            method="POST" if data is not None else "GET",
        )
        try:
            with urllib.request.urlopen(req, timeout=10) as resp:
                return resp.status, resp.read(), dict(resp.headers)
        except urllib.error.HTTPError as err:
            return err.code, err.read(), dict(err.headers)

    def test_sync_endpoints_require_token_and_block_traversal(self) -> None:
        # Missing token -> 403
        st, _, _ = self.request("/api/sync/file/video/flight_clip.mp4")
        self.assertEqual(st, 403)
        st, _, _ = self.request("/api/sync/hash/video/flight_clip.mp4")
        self.assertEqual(st, 403)

        auth = {"X-FlightOS-Token": self.token}
        # Directory traversal -> 404
        st, _, _ = self.request("/api/sync/file/video/..%2Fpaired_devices.json", headers=auth)
        self.assertEqual(st, 404)

        # Valid HTTP Range streaming -> 206 Partial Content
        st, body, hdrs = self.request(
            "/api/sync/file/video/flight_clip.mp4",
            headers={**auth, "Range": "bytes=0-19"},
        )
        self.assertEqual(st, 206)
        self.assertEqual(body, b"FLIGHTOS-VIDEO-DATA-")
        self.assertIn("bytes 0-19/", hdrs.get("Content-Range", ""))

        # Hash endpoint returns deterministic block-tree hash
        st, raw, _ = self.request("/api/sync/hash/video/flight_clip.mp4", headers=auth)
        self.assertEqual(st, 200)
        info = json.loads(raw)
        self.assertEqual(info["blockSize"], BLOCK_HASH_SIZE)
        self.assertEqual(info["rootHash"], compute_block_tree_hash(self.sample_video))

    def test_pairing_persistence_revoke_and_save_backups(self) -> None:
        auth = {"Content-Type": "application/json", "X-FlightOS-Token": self.token, "Origin": self.base}
        st, raw, _ = self.request("/api/devices/pair/start", {"desktopName": "Test PC"}, auth)
        self.assertEqual(st, 200)
        sess = json.loads(raw)["session"]
        self.assertIn("#pair=", sess["pairUrl"])
        self.assertEqual(len(sess["shortCode"]), 9)  # XXXX-XXXX

        st, raw, _ = self.request(
            "/api/devices/pair/complete",
            {"sessionId": sess["sessionId"], "deviceName": "iPhone 16 Pro", "flightosVersion": "0.3.0"},
            auth,
        )
        self.assertEqual(st, 200)
        dev = json.loads(raw)["device"]
        did = dev["deviceId"]

        # Verify persistence across a fresh DeviceRegistry instance
        reloaded = DeviceRegistry(self.cfg.metadata_dir)
        found = reloaded.get_device(did, include_secret=True)
        self.assertIsNotNone(found)
        assert found is not None
        self.assertEqual(found["name"], "iPhone 16 Pro")
        orig_secret = found["pairingSecret"]

        # Save backup & restore retrieval
        st, raw, _ = self.request(
            "/api/devices/saves/backup",
            {"deviceId": did, "gameId": "demo-a", "saves": [{"slot": "slot1", "data": {"score": 42}}]},
            auth,
        )
        self.assertEqual(st, 200)
        st, raw, _ = self.request("/api/devices/saves/get", {"deviceId": did, "gameId": "demo-a"}, auth)
        self.assertEqual(st, 200)
        self.assertEqual(json.loads(raw)["backup"]["saves"][0]["data"]["score"], 42)

        # Revoke rotates secret and blocks inventory updates (403)
        st, _, _ = self.request("/api/devices/revoke", {"deviceId": did}, auth)
        self.assertEqual(st, 200)
        reloaded2 = DeviceRegistry(self.cfg.metadata_dir)
        revoked_dev = reloaded2.get_device(did, include_secret=True)
        assert revoked_dev is not None
        self.assertTrue(revoked_dev["revoked"])
        self.assertNotEqual(revoked_dev["pairingSecret"], orig_secret)

        st, _, _ = self.request("/api/devices/inventory", {"deviceId": did, "inventory": {}}, auth)
        self.assertEqual(st, 403)

        # Forget removes device completely
        st, _, _ = self.request("/api/devices/forget", {"deviceId": did}, auth)
        self.assertEqual(st, 200)
        self.assertIsNone(DeviceRegistry(self.cfg.metadata_dir).get_device(did))


if __name__ == "__main__":
    unittest.main()
