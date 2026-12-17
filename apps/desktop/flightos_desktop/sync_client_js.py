"""Client-side JavaScript for FlightOS Desktop Direct Sync (WebRTC DataChannel + Encrypted Signaling).

Runs inside the authenticated localhost dashboard (http://127.0.0.1:8765/).
Media bytes are streamed in 4 MB HTTP Range slices from localhost and sent in
60 KB binary frames over a LAN-only WebRTC DataChannel directly into Mobile OPFS.
"""
from __future__ import annotations

DESKTOP_SYNC_JS = r"""
/* ==================== FLIGHTOS DIRECT SYNC ENGINE ==================== */
const SYNC_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];
const FRAME_MAGIC = 0x464f5331;
const FRAME_PAYLOAD_SIZE = 60 * 1024;
const HTTP_SLICE_SIZE = 4 * 1024 * 1024;

function bytesToHex(u8) {
  return Array.from(u8).map(b => b.toString(16).padStart(2, '0')).join('');
}
function randomHex(n = 16) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return bytesToHex(b);
}
function b64UrlEncode(str) {
  const b = new TextEncoder().encode(str);
  let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64UrlDecode(str) {
  const c = str.trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = c.length % 4 === 0 ? '' : '='.repeat(4 - (c.length % 4));
  const bin = atob(c + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(out);
}
async function deriveAesKey(secret, domain = 'flightos-sig-aes') {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(domain + ':' + secret));
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}
async function deriveSignalTopic(secret, prefix = 'flightos/v1/') {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('flightos-sig-topic:' + secret));
  return prefix + bytesToHex(new Uint8Array(hash)).slice(0, 32);
}
async function derivePairBootstrap(code) {
  const norm = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return {
    topic: await deriveSignalTopic('pair-bootstrap:' + norm, 'flightos/pair/'),
    key: await deriveAesKey('pair-bootstrap:' + norm, 'flightos-pair-aes'),
  };
}
async function encJson(key, obj) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pt = new TextEncoder().encode(JSON.stringify(obj));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pt));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv, 0); out.set(ct, 12);
  let bin = ''; for (let i = 0; i < out.length; i++) bin += String.fromCharCode(out[i]);
  return btoa(bin);
}
async function decJson(key, b64) {
  const bin = atob(b64);
  const raw = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: raw.subarray(0, 12) }, key, raw.subarray(12));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function hmacSign(secretHex, message) {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode('flightos-auth:' + secretHex),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return bytesToHex(new Uint8Array(sig));
}
async function hmacVerify(secretHex, message, expectedHex) {
  const actual = await hmacSign(secretHex, message);
  if (actual.length !== expectedHex.length) return false;
  let d = 0;
  for (let i = 0; i < actual.length; i++) d |= actual.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  return d === 0;
}

function mqttEncStr(s) {
  const b = new TextEncoder().encode(s);
  const o = new Uint8Array(2 + b.length);
  o[0] = (b.length >> 8) & 0xff; o[1] = b.length & 0xff;
  o.set(b, 2);
  return o;
}
function mqttEncRem(n) {
  const arr = [];
  do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 0x80; arr.push(d); } while (n > 0);
  return new Uint8Array(arr);
}
function concatU8(...arrs) {
  const total = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let off = 0; for (const a of arrs) { out.set(a, off); off += a.length; }
  return out;
}
function mqttPkt(typeByte, body) {
  return concatU8(new Uint8Array([typeByte]), mqttEncRem(body.length), body);
}

async function connectBroker(url, topic, key, onMsg) {
  return new Promise((resolve, reject) => {
    let settled = false;
    let pingTimer = null;
    const ws = new WebSocket(url, 'mqtt');
    ws.binaryType = 'arraybuffer';
    const timer = setTimeout(() => {
      if (!settled) { settled = true; try { ws.close(); } catch {} reject(new Error('timeout')); }
    }, 7000);
    const cleanup = () => { clearTimeout(timer); if (pingTimer) { clearInterval(pingTimer); pingTimer = null; } };
    ws.onerror = () => { if (!settled) { settled = true; cleanup(); reject(new Error('ws error')); } };
    ws.onclose = () => cleanup();
    ws.onopen = () => {
      const cid = 'fosd_' + randomHex(5);
      ws.send(mqttPkt(0x10, concatU8(mqttEncStr('MQTT'), new Uint8Array([4, 2, 0, 45]), mqttEncStr(cid))));
    };
    ws.onmessage = async (ev) => {
      if (!(ev.data instanceof ArrayBuffer)) return;
      const u8 = new Uint8Array(ev.data);
      const pt = u8[0] >> 4;
      if (pt === 2) {
        ws.send(mqttPkt(0x82, concatU8(new Uint8Array([0, 1]), mqttEncStr(topic), new Uint8Array([0]))));
      } else if (pt === 9) {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          pingTimer = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0x00])); }, 25000);
          resolve({
            url,
            async publish(obj) {
              if (ws.readyState !== 1) return;
              const b64 = await encJson(key, obj);
              ws.send(mqttPkt(0x30, concatU8(mqttEncStr(topic), new TextEncoder().encode(b64))));
            },
            close() { cleanup(); try { ws.close(); } catch {} }
          });
        }
      } else if (pt === 3) {
        let idx = 1, b = 0;
        do { if (idx >= u8.length) return; b = u8[idx++]; } while ((b & 128) !== 0);
        const tlen = (u8[idx] << 8) | u8[idx + 1];
        idx += 2 + tlen;
        if (((u8[0] >> 1) & 3) > 0) idx += 2;
        if (idx >= u8.length) return;
        const payload = new TextDecoder().decode(u8.subarray(idx));
        try { onMsg(await decJson(key, payload)); } catch {}
      }
    };
  });
}

async function openSignal(topic, key, onMsg) {
  let lastErr = new Error('No broker');
  for (const url of SYNC_BROKERS) {
    try { return await connectBroker(url, topic, key, onMsg); } catch (e) { lastErr = e; }
  }
  throw lastErr;
}

class DesktopSyncManager {
  constructor() {
    this.syncInfo = { desktopId: '', lanIp: '127.0.0.1', stunPort: 8767, stunRunning: false, mobileUrl: '' };
    this.devices = [];
    this.activePairSession = null;
    this.pairBootstrapSig = null;
    this.pairDeviceSig = null;
    this.listeners = new Map(); // deviceId -> SignalHandle
    this.sessions = new Map();  // deviceId -> { pc, dc, state, authenticated, nonce, pendingReqs }
    this.queue = [];            // Unified transfer queue items
    this.queueRunning = false;
    this.activeQueueItem = null;
    this.cancelRequested = false;
    this.selectedDeviceId = null;
    this.offlinePc = null;
    this.offlineOfferCode = '';
    this.offlineTargetDeviceId = null;
  }

  updateFromState(state) {
    this.syncInfo = state.syncInfo || this.syncInfo;
    this.devices = state.devices || [];
    if (!this.selectedDeviceId) {
      const firstActive = this.devices.find(d => !d.revoked);
      if (firstActive) this.selectedDeviceId = firstActive.deviceId;
    }
    // Ensure we listen on signaling topic for every non-revoked paired device
    for (const dev of this.devices) {
      if (dev.revoked) {
        this.teardownDevice(dev.deviceId);
        continue;
      }
      if (dev.pairingSecret && !this.listeners.has(dev.deviceId)) {
        this.startDeviceListener(dev);
      }
    }
    // Clean up listeners for forgotten devices
    const validIds = new Set(this.devices.map(d => d.deviceId));
    for (const did of Array.from(this.listeners.keys())) {
      if (!validIds.has(did)) this.teardownDevice(did);
    }
  }

  teardownDevice(deviceId) {
    const sig = this.listeners.get(deviceId);
    if (sig) { sig.close(); this.listeners.delete(deviceId); }
    const sess = this.sessions.get(deviceId);
    if (sess) {
      try { sess.dc && sess.dc.close(); } catch {}
      try { sess.pc && sess.pc.close(); } catch {}
      this.sessions.delete(deviceId);
    }
  }

  getConnectionState(deviceId) {
    const s = this.sessions.get(deviceId);
    if (!s) return 'offline';
    if (s.authenticated && s.dc && s.dc.readyState === 'open') return 'connected';
    return s.state || 'connecting';
  }

  getConnectedDevice() {
    if (this.selectedDeviceId && this.getConnectionState(this.selectedDeviceId) === 'connected') {
      return this.devices.find(d => d.deviceId === this.selectedDeviceId) || null;
    }
    return this.devices.find(d => !d.revoked && this.getConnectionState(d.deviceId) === 'connected') || null;
  }

  async startDeviceListener(dev) {
    if (this.listeners.has(dev.deviceId)) return;
    this.listeners.set(dev.deviceId, { close() {} }); // placeholder while connecting
    try {
      const key = await deriveAesKey(dev.pairingSecret);
      const topic = await deriveSignalTopic(dev.pairingSecret);
      const sig = await openSignal(topic, key, (msg) => {
        if (msg.deviceId !== dev.deviceId) return;
        if (msg.type === 'mobile_hello') {
          this.initiateWebRtcOffer(dev, sig, msg.sessionId || null);
        } else if (msg.type === 'answer' && msg.sdp) {
          const sess = this.sessions.get(dev.deviceId);
          if (sess && sess.pc && sess.pc.signalingState === 'have-local-offer') {
            sess.pc.setRemoteDescription(msg.sdp).catch(console.error);
          }
        }
      });
      this.listeners.set(dev.deviceId, sig);
    } catch (e) {
      this.listeners.delete(dev.deviceId);
      console.warn('Signal listener failed for', dev.deviceId, e);
    }
  }

  async startPairingSession() {
    if (this.pairBootstrapSig) { this.pairBootstrapSig.close(); this.pairBootstrapSig = null; }
    if (this.pairDeviceSig) { this.pairDeviceSig.close(); this.pairDeviceSig = null; }

    const res = await postJson('/api/devices/pair/start', { desktopName: 'FlightOS Desktop' });
    if (!res.ok) throw new Error(res.error || 'Không tạo được phiên ghép đôi');
    const sess = res.session;
    this.activePairSession = sess;

    // 1) Listen on 8-char short code bootstrap topic so Mobile can pair by typing code
    const boot = await derivePairBootstrap(sess.shortCode);
    this.pairBootstrapSig = await openSignal(boot.topic, boot.key, async (msg) => {
      if (msg.type === 'pair_request') {
        await this.pairBootstrapSig.publish({
          type: 'pair_bundle',
          bundle: {
            v: 1,
            did: sess.deviceId,
            dt: sess.desktopId,
            dn: sess.desktopName,
            sec: sess.pairingSecret,
            ip: sess.lanIp,
            sp: sess.stunPort,
            sid: sess.sessionId,
          },
        });
      }
    });

    // 2) Listen on the new device's encrypted signaling topic for immediate WebRTC connection
    const devStub = {
      deviceId: sess.deviceId,
      name: 'Thiết bị mới',
      pairingSecret: sess.pairingSecret,
      revoked: false,
      _pairSessionId: sess.sessionId,
    };
    const key = await deriveAesKey(sess.pairingSecret);
    const topic = await deriveSignalTopic(sess.pairingSecret);
    this.pairDeviceSig = await openSignal(topic, key, (msg) => {
      if (msg.deviceId !== sess.deviceId) return;
      if (msg.type === 'mobile_hello') {
        this.initiateWebRtcOffer(devStub, this.pairDeviceSig, sess.sessionId);
      } else if (msg.type === 'answer' && msg.sdp) {
        const s = this.sessions.get(sess.deviceId);
        if (s && s.pc && s.pc.signalingState === 'have-local-offer') {
          s.pc.setRemoteDescription(msg.sdp).catch(console.error);
        }
      }
    });

    return sess;
  }

  async initiateWebRtcOffer(dev, sigHandle, pairSessionId = null) {
    // Reject revoked devices immediately
    const latest = this.devices.find(d => d.deviceId === dev.deviceId);
    if (latest && latest.revoked) return;

    const prev = this.sessions.get(dev.deviceId);
    if (prev) {
      try { prev.dc && prev.dc.close(); } catch {}
      try { prev.pc && prev.pc.close(); } catch {}
    }

    const iceServers = [];
    if (this.syncInfo.lanIp && this.syncInfo.stunPort) {
      iceServers.push({ urls: `stun:${this.syncInfo.lanIp}:${this.syncInfo.stunPort}` });
    }
    const pc = new RTCPeerConnection({ iceServers });
    const dc = pc.createDataChannel('flightos-sync', { ordered: true });
    dc.binaryType = 'arraybuffer';
    dc.bufferedAmountLowThreshold = 1024 * 1024;

    const sessObj = {
      pc, dc, state: 'connecting', authenticated: false,
      nonce: randomHex(16), pairSessionId: pairSessionId || dev._pairSessionId || null,
      pendingReqs: new Map(),
      onTransferMsg: null,
    };
    this.sessions.set(dev.deviceId, sessObj);
    this.attachSessionHandlers(dev, sessObj);

    const iceDone = new Promise(res => {
      const t = setTimeout(res, 2500);
      pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } };
    });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await iceDone;

    await sigHandle.publish({
      type: 'offer',
      deviceId: dev.deviceId,
      sdp: pc.localDescription,
      lanIp: this.syncInfo.lanIp,
      stunPort: this.syncInfo.stunPort,
      ts: Date.now(),
    });
    renderDirectSyncViews();
  }

  async createOfflineOffer(deviceId) {
    const dev = this.devices.find(d => d.deviceId === deviceId && !d.revoked);
    if (!dev) throw new Error('Không tìm thấy thiết bị hợp lệ');
    const iceServers = [];
    if (this.syncInfo.lanIp && this.syncInfo.stunPort) {
      iceServers.push({ urls: `stun:${this.syncInfo.lanIp}:${this.syncInfo.stunPort}` });
    }
    const pc = new RTCPeerConnection({ iceServers });
    const dc = pc.createDataChannel('flightos-sync', { ordered: true });
    dc.binaryType = 'arraybuffer';
    dc.bufferedAmountLowThreshold = 1024 * 1024;

    const sessObj = {
      pc, dc, state: 'connecting', authenticated: false,
      nonce: randomHex(16), pairSessionId: null, pendingReqs: new Map(), onTransferMsg: null,
    };
    this.sessions.set(dev.deviceId, sessObj);
    this.attachSessionHandlers(dev, sessObj);

    const iceDone = new Promise(res => {
      const t = setTimeout(res, 2500);
      pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } };
    });
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await iceDone;
    this.offlineTargetDeviceId = deviceId;
    this.offlineOfferCode = b64UrlEncode(JSON.stringify({
      sdp: pc.localDescription,
      ip: this.syncInfo.lanIp,
      sp: this.syncInfo.stunPort,
    }));
    return this.offlineOfferCode;
  }

  async applyOfflineAnswer(deviceId, encodedAnswer) {
    const sess = this.sessions.get(deviceId);
    if (!sess || !sess.pc) throw new Error('Chưa tạo Offline Offer cho thiết bị này.');
    const parsed = JSON.parse(b64UrlDecode(encodedAnswer));
    await sess.pc.setRemoteDescription(parsed.sdp);
  }

  attachSessionHandlers(dev, sessObj) {
    const { pc, dc } = sessObj;
    pc.oniceconnectionstatechange = () => {
      if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
        sessObj.authenticated = false;
        sessObj.state = 'offline';
        if (this.activeQueueItem && this.activeQueueItem.deviceId === dev.deviceId) {
          this.activeQueueItem.status = 'interrupted';
          this.activeQueueItem.stageText = 'Mất kết nối — sẽ tự tiếp tục khi thiết bị kết nối lại';
        }
        renderDirectSyncViews();
      }
    };

    dc.onopen = async () => {
      sessObj.state = 'authenticating';
      const desktopSig = await hmacSign(dev.pairingSecret, `desktop:${dev.deviceId}:${sessObj.nonce}`);
      dc.send(JSON.stringify({ type: 'auth_challenge', nonce: sessObj.nonce, desktopSig }));
      renderDirectSyncViews();
    };

    dc.onclose = () => {
      sessObj.authenticated = false;
      sessObj.state = 'offline';
      renderDirectSyncViews();
    };

    dc.onmessage = async (ev) => {
      if (typeof ev.data !== 'string') return;
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }

      if (msg.type === 'auth_response') {
        const latest = this.devices.find(d => d.deviceId === dev.deviceId);
        if (latest && latest.revoked) {
          dc.send(JSON.stringify({ type: 'auth_error', reason: 'Thiết bị này đã bị thu hồi quyền truy cập.' }));
          dc.close();
          return;
        }
        const ok = await hmacVerify(dev.pairingSecret, `mobile:${dev.deviceId}:${sessObj.nonce}`, String(msg.mobileSig || ''));
        if (!ok) {
          dc.send(JSON.stringify({ type: 'auth_error', reason: 'Xác thực thiết bị thất bại.' }));
          dc.close();
          return;
        }
        // If completing first-time pairing, persist on Desktop backend
        const sid = sessObj.pairSessionId || msg.sessionId;
        if (sid && !latest) {
          await postJson('/api/devices/pair/complete', {
            sessionId: sid,
            deviceName: msg.deviceName || 'iPhone (FlightOS)',
            flightosVersion: msg.flightosVersion || '0.3.0',
          });
          this.activePairSession = null;
          if (this.pairBootstrapSig) { this.pairBootstrapSig.close(); this.pairBootstrapSig = null; }
          if (this.pairDeviceSig) { this.pairDeviceSig.close(); this.pairDeviceSig = null; }
        }
        sessObj.authenticated = true;
        sessObj.state = 'connected';
        this.selectedDeviceId = dev.deviceId;
        dc.send(JSON.stringify({ type: 'auth_ok' }));
        await refresh();
        // Auto-resume any waiting/interrupted items for this device
        this.processQueue();
        return;
      }

      if (!sessObj.authenticated) return;

      if (msg.type === 'inventory_response') {
        await postJson('/api/devices/inventory', {
          deviceId: dev.deviceId,
          deviceName: msg.deviceName,
          flightosVersion: msg.flightosVersion,
          inventory: {
            storage: msg.storage,
            videoCount: msg.videoCount,
            gameCount: msg.gameCount,
            videos: msg.videos || [],
            games: msg.games || [],
          },
        });
        await refresh();
        return;
      }

      if (msg.type === 'delete_video_result' || msg.type === 'uninstall_game_result' || msg.type === 'backup_saves_response' || msg.type === 'restore_saves_response') {
        const resolver = sessObj.pendingReqs.get(msg.requestId);
        if (resolver) {
          sessObj.pendingReqs.delete(msg.requestId);
          resolver(msg);
        }
        return;
      }

      if (sessObj.onTransferMsg) {
        sessObj.onTransferMsg(msg);
      }
    };
  }

  sendRpc(deviceId, payload, timeoutMs = 60000) {
    const sess = this.sessions.get(deviceId);
    if (!sess || !sess.authenticated || sess.dc.readyState !== 'open') {
      return Promise.reject(new Error('Thiết bị chưa kết nối.'));
    }
    const requestId = 'req_' + randomHex(6);
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => {
        sess.pendingReqs.delete(requestId);
        reject(new Error('Hết thời gian chờ phản hồi từ iPhone.'));
      }, timeoutMs);
      sess.pendingReqs.set(requestId, (resp) => { clearTimeout(t); resolve(resp); });
      sess.dc.send(JSON.stringify({ ...payload, requestId }));
    });
  }

  requestInventory(deviceId) {
    const sess = this.sessions.get(deviceId);
    if (sess && sess.authenticated && sess.dc.readyState === 'open') {
      sess.dc.send(JSON.stringify({ type: 'inventory_request' }));
    }
  }

  enqueueTransfer(kind, fileName, title, sizeBytes, deviceId = null) {
    const targetDev = deviceId || this.selectedDeviceId || (this.getConnectedDevice() && this.getConnectedDevice().deviceId);
    if (!targetDev) {
      alert('Chưa có thiết bị nào được ghép đôi. Hãy vào mục "Thiết bị" để ghép đôi iPhone trước.');
      switchView('devices');
      return null;
    }
    const item = {
      id: 'tr_' + randomHex(6),
      deviceId: targetDev,
      kind,
      fileName,
      title: title || fileName,
      sizeBytes: sizeBytes || 0,
      sentBytes: 0,
      speedBytesPerSec: 0,
      etaSec: null,
      status: this.getConnectionState(targetDev) === 'connected' ? 'preparing' : 'waiting',
      stageText: this.getConnectionState(targetDev) === 'connected' ? 'Đang xếp hàng...' : 'Đang chờ thiết bị kết nối...',
      error: '',
    };
    this.queue.unshift(item);
    renderDirectSyncViews();
    this.processQueue();
    return item;
  }

  cancelQueueItem(itemId) {
    const item = this.queue.find(q => q.id === itemId);
    if (!item) return;
    if (this.activeQueueItem && this.activeQueueItem.id === itemId) {
      this.cancelRequested = true;
      const sess = this.sessions.get(item.deviceId);
      if (sess && sess.dc && sess.dc.readyState === 'open') {
        sess.dc.send(JSON.stringify({ type: 'transfer_cancel', transferId: item.id }));
      }
    } else if (item.status === 'waiting' || item.status === 'preparing' || item.status === 'interrupted') {
      item.status = 'cancelled';
      item.stageText = 'Đã hủy';
    }
    renderDirectSyncViews();
  }

  async processQueue() {
    if (this.queueRunning) return;
    this.queueRunning = true;
    try {
      while (true) {
        const next = [...this.queue].reverse().find(
          q => (q.status === 'waiting' || q.status === 'preparing' || q.status === 'interrupted') &&
               this.getConnectionState(q.deviceId) === 'connected'
        );
        if (!next) break;
        await this.executeTransferItem(next);
      }
    } finally {
      this.queueRunning = false;
      this.activeQueueItem = null;
      renderDirectSyncViews();
    }
  }

  async executeTransferItem(item) {
    this.activeQueueItem = item;
    this.cancelRequested = false;
    const sess = this.sessions.get(item.deviceId);
    if (!sess || !sess.authenticated || sess.dc.readyState !== 'open') {
      item.status = 'waiting';
      item.stageText = 'Đang chờ thiết bị kết nối...';
      return;
    }

    try {
      item.status = 'preparing';
      item.stageText = 'Đang tính mã băm toàn vẹn SHA-256...';
      renderDirectSyncViews();

      const metaResp = await fetch(`/api/sync/hash/${item.kind}/${encodeURIComponent(item.fileName)}`, {
        headers: { 'X-FlightOS-Token': API_TOKEN },
      });
      if (!metaResp.ok) throw new Error('Không đọc được thông tin tệp trên Desktop');
      const meta = await metaResp.json();
      item.sizeBytes = meta.sizeBytes;
      item.title = meta.title || item.title;

      // Send transfer_offer and wait for accept / already_installed / reject
      const offerReply = await new Promise((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('iPhone không phản hồi yêu cầu nhận tệp')), 20000);
        sess.onTransferMsg = (m) => {
          if (m.transferId !== item.id) return;
          if (m.type === 'transfer_accept' || m.type === 'transfer_already_installed' || m.type === 'transfer_reject') {
            clearTimeout(t);
            resolve(m);
          }
        };
        sess.dc.send(JSON.stringify({
          type: 'transfer_offer',
          transferId: item.id,
          kind: item.kind,
          fileName: meta.fileName,
          title: meta.title,
          sizeBytes: meta.sizeBytes,
          rootHash: meta.rootHash,
          blockSize: meta.blockSize,
          durationSec: meta.durationSec || null,
          subtitleVtt: meta.subtitleVtt || null,
          subtitleLabel: meta.subtitleLabel || null,
          gameId: meta.gameId || null,
          version: meta.version || null,
        }));
      });

      if (offerReply.type === 'transfer_already_installed') {
        item.status = 'completed';
        item.sentBytes = item.sizeBytes;
        item.stageText = 'Đã có sẵn & xác minh offline trên thiết bị';
        renderDirectSyncViews();
        return;
      }
      if (offerReply.type === 'transfer_reject') {
        item.status = 'failed';
        item.error = offerReply.message || offerReply.reason || 'Thiết bị từ chối nhận tệp';
        item.stageText = item.error;
        renderDirectSyncViews();
        return;
      }

      const resumeOffset = Number(offerReply.resumeOffset || 0);
      item.status = 'transferring';
      item.sentBytes = resumeOffset;
      item.stageText = resumeOffset > 0 ? `Đang tiếp tục từ ${fmtBytes(resumeOffset)}...` : 'Đang truyền trực tiếp qua Wi-Fi LAN...';
      renderDirectSyncViews();

      let verifyResolve, verifyReject;
      const verifyPromise = new Promise((res, rej) => { verifyResolve = res; verifyReject = rej; });
      const tStart = performance.now();

      sess.onTransferMsg = (m) => {
        if (m.transferId !== item.id) return;
        if (m.type === 'transfer_progress_ack') {
          item.sentBytes = Math.max(item.sentBytes, Number(m.receivedBytes || 0));
          if (m.stage === 'verifying') {
            item.status = 'verifying';
            item.stageText = 'Đang xác minh SHA-256 trên iPhone...';
          } else if (m.stage === 'installing') {
            item.status = 'installing';
            item.stageText = 'Đang giải nén & cài game vào OPFS...';
          }
          if (m.speedBytesPerSec) {
            item.speedBytesPerSec = m.speedBytesPerSec;
            const rem = Math.max(0, item.sizeBytes - item.sentBytes);
            item.etaSec = rem / m.speedBytesPerSec;
          }
          renderDirectSyncViews();
        } else if (m.type === 'transfer_verified') {
          verifyResolve(m);
        } else if (m.type === 'transfer_error') {
          verifyReject(new Error(m.error || 'Lỗi xác minh trên iPhone'));
        } else if (m.type === 'transfer_cancel') {
          this.cancelRequested = true;
          verifyReject(new Error('CANCELLED'));
        }
      };

      const waitLow = () => new Promise((res, rej) => {
        if (sess.dc.readyState !== 'open') return rej(new Error('DISCONNECTED'));
        if (sess.dc.bufferedAmount <= sess.dc.bufferedAmountLowThreshold) return res();
        sess.dc.onbufferedamountlow = () => { sess.dc.onbufferedamountlow = null; res(); };
      });

      let offset = resumeOffset;
      let lastUiMs = 0;
      while (offset < meta.sizeBytes) {
        if (this.cancelRequested) throw new Error('CANCELLED');
        if (sess.dc.readyState !== 'open') throw new Error('DISCONNECTED');

        const end = Math.min(offset + HTTP_SLICE_SIZE, meta.sizeBytes) - 1;
        const resp = await fetch(`/api/sync/file/${item.kind}/${encodeURIComponent(meta.fileName)}`, {
          headers: { 'X-FlightOS-Token': API_TOKEN, Range: `bytes=${offset}-${end}` },
        });
        if (!resp.ok && resp.status !== 206) throw new Error('Lỗi đọc tệp cục bộ: ' + resp.status);
        const sliceU8 = new Uint8Array(await resp.arrayBuffer());

        let pos = 0;
        while (pos < sliceU8.byteLength) {
          if (this.cancelRequested) throw new Error('CANCELLED');
          if (sess.dc.readyState !== 'open') throw new Error('DISCONNECTED');
          if (sess.dc.bufferedAmount >= 4 * 1024 * 1024) await waitLow();
          const n = Math.min(FRAME_PAYLOAD_SIZE, sliceU8.byteLength - pos);
          const pkt = new ArrayBuffer(16 + n);
          const dv = new DataView(pkt);
          dv.setUint32(0, FRAME_MAGIC, true);
          dv.setBigUint64(4, BigInt(offset + pos), true);
          dv.setUint32(12, n, true);
          new Uint8Array(pkt, 16).set(sliceU8.subarray(pos, pos + n));
          sess.dc.send(pkt);
          pos += n;
        }
        offset += sliceU8.byteLength;

        const now = performance.now();
        if (now - lastUiMs >= 300) {
          lastUiMs = now;
          const elapsed = Math.max((now - tStart) / 1000, 0.05);
          const speed = (offset - resumeOffset) / elapsed;
          item.sentBytes = Math.max(item.sentBytes, offset - sess.dc.bufferedAmount);
          item.speedBytesPerSec = speed;
          item.etaSec = speed > 0 ? Math.max(0, meta.sizeBytes - item.sentBytes) / speed : null;
          renderDirectSyncViews();
        }
      }

      if (this.cancelRequested) throw new Error('CANCELLED');
      sess.dc.send(JSON.stringify({ type: 'transfer_complete', transferId: item.id }));
      item.status = 'verifying';
      item.stageText = 'Đang xác minh toàn vẹn & hoàn tất trên iPhone...';
      renderDirectSyncViews();

      await verifyPromise;
      item.status = 'completed';
      item.sentBytes = item.sizeBytes;
      item.etaSec = 0;
      item.stageText = item.kind === 'game' ? 'Đã cài đặt & xác minh offline trên iPhone' : 'Đã lưu & xác minh offline trên iPhone';
      renderDirectSyncViews();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'CANCELLED') {
        item.status = 'cancelled';
        item.stageText = 'Đã hủy';
      } else if (msg === 'DISCONNECTED') {
        item.status = 'interrupted';
        item.stageText = 'Mất kết nối — sẽ tự tiếp tục khi thiết bị kết nối lại';
      } else {
        item.status = 'failed';
        item.error = msg;
        item.stageText = 'Lỗi: ' + msg;
      }
      renderDirectSyncViews();
    } finally {
      if (sess) sess.onTransferMsg = null;
    }
  }
}

const syncManager = new DesktopSyncManager();
window.__desktopSync = syncManager;
"""
