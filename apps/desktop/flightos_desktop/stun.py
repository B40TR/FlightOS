"""Minimal RFC 5389 local-LAN STUN Binding responder (stdlib only).

Why this exists:
Modern browsers (Chrome, Edge, Safari/WebKit) obfuscate host ICE candidates as
mDNS `.local` hostnames when microphone/camera permissions are not granted.
On Windows + iOS home Wi-Fi networks, `.local` resolution occasionally fails
or stalls. By running a tiny UDP STUN responder on the laptop's LAN IP and
passing `stun:<lan-ip>:<port>` in `RTCPeerConnection.iceServers`, both Desktop
and iPhone receive their real LAN IPv4 `srflx` ICE candidates — 100% locally,
with zero external servers and zero media leaving the Wi-Fi network.
"""
from __future__ import annotations

import ipaddress
import socket
import struct
import threading

STUN_BINDING_REQUEST = 0x0001
STUN_BINDING_SUCCESS = 0x0101
STUN_MAGIC_COOKIE = 0x2112A442
ATTR_XOR_MAPPED_ADDRESS = 0x0020


def build_stun_binding_response(request: bytes, client_ip: str, client_port: int) -> bytes | None:
    """Parse an RFC 5389 STUN Binding Request and build a Binding Success Response."""
    if len(request) < 20:
        return None
    msg_type, _msg_len, magic = struct.unpack("!HHI", request[:8])
    if msg_type != STUN_BINDING_REQUEST or magic != STUN_MAGIC_COOKIE:
        return None
    tx_id = request[8:20]

    try:
        addr = ipaddress.ip_address(client_ip)
    except ValueError:
        return None

    # Security: only answer private/loopback/link-local LAN clients
    if not (addr.is_private or addr.is_loopback or addr.is_link_local):
        return None

    xport = client_port ^ (STUN_MAGIC_COOKIE >> 16)
    if isinstance(addr, ipaddress.IPv4Address):
        xip = int(addr) ^ STUN_MAGIC_COOKIE
        attr_val = struct.pack("!BBHI", 0, 0x01, xport, xip)
    else:
        cookie_tx = struct.pack("!I", STUN_MAGIC_COOKIE) + tx_id
        raw_ip = addr.packed
        xip_bytes = bytes(a ^ b for a, b in zip(raw_ip, cookie_tx))
        attr_val = struct.pack("!BBH", 0, 0x02, xport) + xip_bytes

    attr = struct.pack("!HH", ATTR_XOR_MAPPED_ADDRESS, len(attr_val)) + attr_val
    header = struct.pack("!HHI", STUN_BINDING_SUCCESS, len(attr), STUN_MAGIC_COOKIE) + tx_id
    return header + attr


class LocalStunServer:
    """Background UDP STUN Binding responder bound to 0.0.0.0:<port>."""

    def __init__(self, port: int = 8767, host: str = "0.0.0.0") -> None:
        self.host = host
        self.port = port
        self._sock: socket.socket | None = None
        self._thread: threading.Thread | None = None
        self._stop_event = threading.Event()

    @property
    def running(self) -> bool:
        return self._sock is not None and not self._stop_event.is_set()

    def start(self) -> int:
        if self.running and self._sock is not None:
            return self._sock.getsockname()[1]
        self._stop_event.clear()
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        sock.bind((self.host, self.port))
        sock.settimeout(0.5)
        self._sock = sock
        self.port = sock.getsockname()[1]
        self._thread = threading.Thread(target=self._serve, name="flightos-stun", daemon=True)
        self._thread.start()
        return self.port

    def _serve(self) -> None:
        sock = self._sock
        if sock is None:
            return
        while not self._stop_event.is_set():
            try:
                data, (client_ip, client_port) = sock.recvfrom(2048)
            except socket.timeout:
                continue
            except OSError:
                break
            resp = build_stun_binding_response(data, client_ip, client_port)
            if resp:
                try:
                    sock.sendto(resp, (client_ip, client_port))
                except OSError:
                    pass

    def stop(self) -> None:
        self._stop_event.set()
        if self._sock is not None:
            try:
                self._sock.close()
            except OSError:
                pass
            self._sock = None
        if self._thread is not None:
            self._thread.join(timeout=1.5)
            self._thread = None
