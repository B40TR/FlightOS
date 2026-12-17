/**
 * Cryptographic primitives & zero-knowledge encrypted signaling for FlightOS Direct Sync.
 *
 * Security model:
 * - Signaling carries ONLY AES-256-GCM encrypted WebRTC SDP Offer/Answer (~1.5 KB).
 * - Topic names are opaque SHA-256 hashes of the pairing secret (zero PII/device info).
 * - Media bytes NEVER touch the signaling broker; they travel strictly peer-to-peer over LAN WebRTC.
 * - DataChannel sessions are authenticated via HMAC-SHA256 challenge-response with fresh nonces.
 */

export const FRAME_MAGIC = 0x464f5331; // "FOS1"
export const FRAME_HEADER_BYTES = 16;

export const SIGNAL_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://test.mosquitto.org:8081/mqtt',
];

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function randomHex(byteCount = 16): string {
  const buf = new Uint8Array(byteCount);
  crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export function b64UrlEncode(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function b64UrlDecode(encoded: string): string {
  const clean = encoded.trim().replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 === 0 ? '' : '='.repeat(4 - (clean.length % 4));
  const bin = atob(clean + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export async function deriveAesKey(secret: string, domain = 'flightos-sig-aes'): Promise<CryptoKey> {
  const raw = new TextEncoder().encode(`${domain}:${secret}`);
  const hash = await crypto.subtle.digest('SHA-256', raw);
  return crypto.subtle.importKey('raw', hash, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

export async function deriveSignalTopic(secret: string, prefix = 'flightos/v1/'): Promise<string> {
  const raw = new TextEncoder().encode(`flightos-sig-topic:${secret}`);
  const hash = await crypto.subtle.digest('SHA-256', raw);
  return `${prefix}${bytesToHex(new Uint8Array(hash)).slice(0, 32)}`;
}

export async function derivePairBootstrap(code: string): Promise<{ topic: string; key: CryptoKey }> {
  const normalized = code.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const topic = await deriveSignalTopic(`pair-bootstrap:${normalized}`, 'flightos/pair/');
  const key = await deriveAesKey(`pair-bootstrap:${normalized}`, 'flightos-pair-aes');
  return { topic, key };
}

export async function encryptJson(key: CryptoKey, obj: unknown): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pt = new TextEncoder().encode(JSON.stringify(obj));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, pt));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv, 0);
  out.set(ct, 12);
  let bin = '';
  for (let i = 0; i < out.length; i++) bin += String.fromCharCode(out[i]);
  return btoa(bin);
}

export async function decryptJson<T = Record<string, unknown>>(key: CryptoKey, b64: string): Promise<T> {
  const bin = atob(b64);
  const raw = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
  if (raw.length < 13) throw new Error('Ciphertext too short');
  const iv = raw.subarray(0, 12);
  const ct = raw.subarray(12);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(pt)) as T;
}

export async function hmacSign(secretHex: string, message: string): Promise<string> {
  const keyBytes = new TextEncoder().encode(`flightos-auth:${secretHex}`);
  const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return bytesToHex(new Uint8Array(sig));
}

export async function hmacVerify(secretHex: string, message: string, expectedHex: string): Promise<boolean> {
  const actual = await hmacSign(secretHex, message);
  if (actual.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) {
    diff |= actual.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

export function decodeBinaryFrame(buf: ArrayBuffer): { offset: number; length: number } | null {
  if (buf.byteLength < FRAME_HEADER_BYTES) return null;
  const dv = new DataView(buf);
  const magic = dv.getUint32(0, true);
  if (magic !== FRAME_MAGIC) return null;
  const offset = Number(dv.getBigUint64(4, true));
  const length = dv.getUint32(12, true);
  if (FRAME_HEADER_BYTES + length > buf.byteLength) return null;
  return { offset, length };
}

export interface SignalHandle {
  brokerUrl: string;
  publish(obj: unknown, retain?: boolean): Promise<void>;
  close(): void;
}

function mqttEncodeString(s: string): Uint8Array {
  const b = new TextEncoder().encode(s);
  const out = new Uint8Array(2 + b.length);
  out[0] = (b.length >> 8) & 0xff;
  out[1] = b.length & 0xff;
  out.set(b, 2);
  return out;
}

function mqttEncodeRemLen(n: number): Uint8Array {
  const bytes: number[] = [];
  let rem = n;
  do {
    let d = rem % 128;
    rem = Math.floor(rem / 128);
    if (rem > 0) d |= 0x80;
    bytes.push(d);
  } while (rem > 0);
  return new Uint8Array(bytes);
}

function concatBytes(...arrs: Uint8Array[]): Uint8Array {
  const total = arrs.reduce((s, a) => s + a.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const a of arrs) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

function mqttPacket(typeByte: number, body: Uint8Array): Uint8Array {
  return concatBytes(new Uint8Array([typeByte]), mqttEncodeRemLen(body.length), body);
}

async function connectSingleBroker(
  brokerUrl: string,
  topic: string,
  key: CryptoKey,
  onMsg: (obj: Record<string, unknown>) => void,
  timeoutMs = 7000
): Promise<SignalHandle> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    const ws = new WebSocket(brokerUrl, 'mqtt');
    ws.binaryType = 'arraybuffer';

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        try {
          ws.close();
        } catch {
          // ignore
        }
        reject(new Error(`Signaling broker timeout: ${brokerUrl}`));
      }
    }, timeoutMs);

    const cleanup = () => {
      window.clearTimeout(timer);
      if (pingTimer !== null) {
        clearInterval(pingTimer);
        pingTimer = null;
      }
    };

    ws.onerror = () => {
      if (!settled) {
        settled = true;
        cleanup();
        reject(new Error(`Signaling broker failed: ${brokerUrl}`));
      }
    };

    ws.onclose = () => {
      cleanup();
    };

    ws.onopen = () => {
      const clientId = `fosm_${randomHex(5)}`;
      const vh = concatBytes(mqttEncodeString('MQTT'), new Uint8Array([4, 2, 0, 45]));
      ws.send(mqttPacket(0x10, concatBytes(vh, mqttEncodeString(clientId))));
    };

    ws.onmessage = async (ev) => {
      if (!(ev.data instanceof ArrayBuffer)) return;
      const u8 = new Uint8Array(ev.data);
      if (u8.length < 2) return;
      const ptype = u8[0] >> 4;
      if (ptype === 2) {
        // CONNACK -> SUBSCRIBE
        ws.send(mqttPacket(0x82, concatBytes(new Uint8Array([0, 1]), mqttEncodeString(topic), new Uint8Array([0]))));
      } else if (ptype === 9) {
        // SUBACK -> ready
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          pingTimer = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(new Uint8Array([0xc0, 0x00])); // PINGREQ
            }
          }, 25000);
          resolve({
            brokerUrl,
            async publish(obj: unknown, retain = false) {
              if (ws.readyState !== WebSocket.OPEN) {
                throw new Error('Signaling channel is closed');
              }
              const b64 = await encryptJson(key, obj);
              const hdr = retain ? 0x31 : 0x30;
              ws.send(mqttPacket(hdr, concatBytes(mqttEncodeString(topic), new TextEncoder().encode(b64))));
            },
            close() {
              cleanup();
              try {
                ws.close();
              } catch {
                // ignore
              }
            },
          });
        }
      } else if (ptype === 3) {
        // PUBLISH
        let idx = 1;
        let b = 0;
        do {
          if (idx >= u8.length) return;
          b = u8[idx++];
        } while ((b & 128) !== 0);
        if (idx + 2 > u8.length) return;
        const tlen = (u8[idx] << 8) | u8[idx + 1];
        idx += 2 + tlen;
        const qos = (u8[0] >> 1) & 3;
        if (qos > 0) idx += 2;
        if (idx >= u8.length) return;
        const payload = new TextDecoder().decode(u8.subarray(idx));
        try {
          const obj = await decryptJson(key, payload);
          onMsg(obj);
        } catch {
          // Ignore messages encrypted with a different key or malformed
        }
      }
    };
  });
}

export async function connectEncryptedSignal(
  topic: string,
  key: CryptoKey,
  onMsg: (obj: Record<string, unknown>) => void
): Promise<SignalHandle> {
  let lastErr: Error = new Error('No signaling brokers available');
  for (const url of SIGNAL_BROKERS) {
    try {
      return await connectSingleBroker(url, topic, key, onMsg);
    } catch (err) {
      lastErr = err instanceof Error ? err : new Error(String(err));
    }
  }
  throw lastErr;
}
