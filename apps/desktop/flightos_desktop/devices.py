"""Paired device registry, pairing sessions, content hashing, and game save backups.

All persisted state lives under `FlightOS Media/Metadata/`, which is gitignored
so pairing secrets, device identities, and personal saves are never committed.
"""
from __future__ import annotations

import base64
import hashlib
import json
import secrets
import threading
import time
import uuid
from pathlib import Path
from typing import Any

from .transfer import generate_qr_svg

BLOCK_HASH_SIZE = 4 * 1024 * 1024  # 4 MB block-tree SHA-256 (matches Mobile WebCrypto worker)
PAIR_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
PAIR_SESSION_TTL_SEC = 300
DEFAULT_MOBILE_URL = "https://b40tr.github.io/FlightOS/"


def compute_block_tree_hash(file_path: Path, block_size: int = BLOCK_HASH_SIZE) -> str:
    """Compute SHA-256 of concatenated 4 MB block SHA-256 digests.

    Matches Mobile's hardware-accelerated WebCrypto verification in opfs-worker.
    Streams the file in 4 MB slices so multi-GB videos use bounded RAM.
    """
    block_hashes: list[bytes] = []
    with file_path.open("rb") as fh:
        while True:
            chunk = fh.read(block_size)
            if not chunk:
                break
            block_hashes.append(hashlib.sha256(chunk).digest())
    root = hashlib.sha256()
    for h in block_hashes:
        root.update(h)
    return root.hexdigest()


def _generate_pair_code() -> str:
    chars = "".join(secrets.choice(PAIR_CODE_ALPHABET) for _ in range(8))
    return f"{chars[:4]}-{chars[4:]}"


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


class DeviceRegistry:
    """Thread-safe persistent store for paired mobile devices and pairing sessions."""

    def __init__(self, metadata_dir: Path, mobile_url: str = DEFAULT_MOBILE_URL) -> None:
        self.metadata_dir = metadata_dir.resolve()
        self.metadata_dir.mkdir(parents=True, exist_ok=True)
        self.store_path = self.metadata_dir / "paired_devices.json"
        self.hash_cache_path = self.metadata_dir / "hash_cache.json"
        self.save_backups_dir = self.metadata_dir / "save_backups"
        self.save_backups_dir.mkdir(parents=True, exist_ok=True)
        self.mobile_url = mobile_url
        self._lock = threading.Lock()
        self._pairing_sessions: dict[str, dict[str, Any]] = {}
        self._hash_cache: dict[str, dict[str, Any]] = self._load_json(self.hash_cache_path, {})
        state = self._load_json(self.store_path, {})
        self.desktop_id: str = state.get("desktopId") or f"desktop-{uuid.uuid4().hex[:12]}"
        self._devices: dict[str, dict[str, Any]] = state.get("devices") or {}
        self._save_state()

    @staticmethod
    def _load_json(path: Path, default: Any) -> Any:
        if not path.exists():
            return default
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return default

    @staticmethod
    def _atomic_write_json(path: Path, data: Any) -> None:
        tmp = path.with_suffix(path.suffix + ".tmp")
        tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
        tmp.replace(path)

    def _save_state(self) -> None:
        self._atomic_write_json(
            self.store_path,
            {
                "schemaVersion": 1,
                "desktopId": self.desktop_id,
                "devices": self._devices,
            },
        )

    def get_cached_hash(self, file_path: Path) -> str:
        st = file_path.stat()
        key = str(file_path.resolve())
        with self._lock:
            entry = self._hash_cache.get(key)
            if entry and entry.get("size") == st.st_size and entry.get("mtimeNs") == st.st_mtime_ns:
                return str(entry["rootHash"])
        root_hash = compute_block_tree_hash(file_path)
        with self._lock:
            self._hash_cache[key] = {
                "size": st.st_size,
                "mtimeNs": st.st_mtime_ns,
                "rootHash": root_hash,
            }
            try:
                self._atomic_write_json(self.hash_cache_path, self._hash_cache)
            except OSError:
                pass
        return root_hash

    def _prune_expired_sessions(self) -> None:
        now = time.time()
        expired = [sid for sid, s in self._pairing_sessions.items() if s["expiresAt"] < now]
        for sid in expired:
            self._pairing_sessions.pop(sid, None)

    def create_pairing_session(self, lan_ip: str, stun_port: int, desktop_name: str = "FlightOS Desktop") -> dict[str, Any]:
        with self._lock:
            self._prune_expired_sessions()
            session_id = uuid.uuid4().hex[:16]
            device_id = f"dev-{uuid.uuid4().hex[:12]}"
            pairing_secret = secrets.token_hex(32)  # 256-bit secret
            short_code = _generate_pair_code()
            now = time.time()
            expires_at = now + PAIR_SESSION_TTL_SEC

            compact_payload = {
                "v": 1,
                "did": device_id,
                "dt": self.desktop_id,
                "dn": desktop_name,
                "sec": pairing_secret,
                "ip": lan_ip,
                "sp": stun_port,
            }
            encoded_payload = _b64url_encode(json.dumps(compact_payload, separators=(",", ":")).encode("utf-8"))
            # Use URL fragment (#pair=...) so secrets are never sent in HTTP requests or logs.
            pair_url = f"{self.mobile_url}#pair={encoded_payload}"

            session = {
                "sessionId": session_id,
                "deviceId": device_id,
                "desktopId": self.desktop_id,
                "desktopName": desktop_name,
                "pairingSecret": pairing_secret,
                "shortCode": short_code,
                "lanIp": lan_ip,
                "stunPort": stun_port,
                "pairUrl": pair_url,
                "manualPayload": encoded_payload,
                "qrSvg": generate_qr_svg(pair_url),
                "createdAt": int(now * 1000),
                "expiresAt": expires_at,
                "expiresAtMs": int(expires_at * 1000),
                "completed": False,
            }
            self._pairing_sessions[session_id] = session
            return dict(session)

    def complete_pairing(
        self,
        session_id: str,
        device_name: str,
        flightos_version: str = "0.2.0",
        user_agent: str = "",
    ) -> dict[str, Any]:
        with self._lock:
            self._prune_expired_sessions()
            sess = self._pairing_sessions.get(session_id)
            if not sess:
                raise ValueError("Phiên ghép đôi không tồn tại hoặc đã hết hạn.")
            if sess.get("completed"):
                existing = self._devices.get(sess["deviceId"])
                if existing:
                    return dict(existing)
            now_ms = int(time.time() * 1000)
            clean_name = (device_name or "iPhone FlightOS").strip()[:64] or "iPhone FlightOS"
            record: dict[str, Any] = {
                "deviceId": sess["deviceId"],
                "name": clean_name,
                "pairingSecret": sess["pairingSecret"],
                "permissions": {
                    "transferVideos": True,
                    "installGames": True,
                    "deleteMedia": True,
                    "manageSaves": True,
                },
                "revoked": False,
                "pairedAt": now_ms,
                "lastConnectedAt": now_ms,
                "flightosVersion": (flightos_version or "0.2.0")[:32],
                "userAgent": (user_agent or "")[:200],
                "inventory": None,
            }
            self._devices[record["deviceId"]] = record
            sess["completed"] = True
            self._save_state()
            return dict(record)

    def list_devices(self, include_secrets: bool = False) -> list[dict[str, Any]]:
        with self._lock:
            out = []
            for d in sorted(self._devices.values(), key=lambda x: x.get("lastConnectedAt") or x.get("pairedAt") or 0, reverse=True):
                item = dict(d)
                if not include_secrets:
                    item.pop("pairingSecret", None)
                out.append(item)
            return out

    def get_device(self, device_id: str, include_secret: bool = False) -> dict[str, Any] | None:
        with self._lock:
            d = self._devices.get(device_id)
            if not d:
                return None
            item = dict(d)
            if not include_secret:
                item.pop("pairingSecret", None)
            return item

    def update_device_inventory(
        self,
        device_id: str,
        inventory: dict[str, Any],
        flightos_version: str | None = None,
        device_name: str | None = None,
    ) -> dict[str, Any]:
        with self._lock:
            d = self._devices.get(device_id)
            if not d:
                raise KeyError("Device not found")
            if d.get("revoked"):
                raise PermissionError("Device access has been revoked")
            d["lastConnectedAt"] = int(time.time() * 1000)
            if flightos_version:
                d["flightosVersion"] = str(flightos_version)[:32]
            if device_name and not d.get("customRenamed"):
                d["name"] = str(device_name).strip()[:64] or d["name"]
            d["inventory"] = inventory
            self._save_state()
            return dict(d)

    def rename_device(self, device_id: str, new_name: str) -> dict[str, Any]:
        clean = (new_name or "").strip()[:64]
        if not clean:
            raise ValueError("Tên thiết bị không được để trống.")
        with self._lock:
            d = self._devices.get(device_id)
            if not d:
                raise KeyError("Device not found")
            d["name"] = clean
            d["customRenamed"] = True
            self._save_state()
            return dict(d)

    def revoke_device(self, device_id: str) -> bool:
        with self._lock:
            d = self._devices.get(device_id)
            if not d:
                return False
            d["revoked"] = True
            # Rotate secret so any stale signaling channel immediately stops working
            d["pairingSecret"] = secrets.token_hex(32)
            self._save_state()
            return True

    def forget_device(self, device_id: str) -> bool:
        with self._lock:
            removed = self._devices.pop(device_id, None) is not None
            if removed:
                self._save_state()
            return removed

    def save_game_backup(self, device_id: str, game_id: str, saves: list[dict[str, Any]]) -> dict[str, Any]:
        safe_dev = "".join(c for c in device_id if c.isalnum() or c in "-_")[:48]
        safe_game = "".join(c for c in game_id if c.isalnum() or c in "-_")[:48]
        if not safe_dev or not safe_game:
            raise ValueError("Invalid device or game ID")
        dev_dir = self.save_backups_dir / safe_dev
        dev_dir.mkdir(parents=True, exist_ok=True)
        payload = {
            "deviceId": safe_dev,
            "gameId": safe_game,
            "backedUpAt": int(time.time() * 1000),
            "slotCount": len(saves),
            "saves": saves,
        }
        target = dev_dir / f"{safe_game}.json"
        self._atomic_write_json(target, payload)
        return {"deviceId": safe_dev, "gameId": safe_game, "backedUpAt": payload["backedUpAt"], "slotCount": len(saves)}

    def list_game_backups(self, device_id: str) -> list[dict[str, Any]]:
        safe_dev = "".join(c for c in device_id if c.isalnum() or c in "-_")[:48]
        dev_dir = self.save_backups_dir / safe_dev
        if not dev_dir.exists():
            return []
        out = []
        for p in sorted(dev_dir.glob("*.json"), key=lambda x: x.stat().st_mtime, reverse=True):
            data = self._load_json(p, None)
            if isinstance(data, dict):
                out.append({
                    "gameId": data.get("gameId") or p.stem,
                    "backedUpAt": data.get("backedUpAt"),
                    "slotCount": data.get("slotCount", 0),
                })
        return out

    def get_game_backup(self, device_id: str, game_id: str) -> dict[str, Any] | None:
        safe_dev = "".join(c for c in device_id if c.isalnum() or c in "-_")[:48]
        safe_game = "".join(c for c in game_id if c.isalnum() or c in "-_")[:48]
        target = self.save_backups_dir / safe_dev / f"{safe_game}.json"
        if not target.is_file():
            return None
        data = self._load_json(target, None)
        return data if isinstance(data, dict) else None
