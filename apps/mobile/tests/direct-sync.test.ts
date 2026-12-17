import { describe, expect, it } from 'vitest';
import {
  b64UrlDecode,
  b64UrlEncode,
  decodeBinaryFrame,
  decryptJson,
  deriveAesKey,
  derivePairBootstrap,
  deriveSignalTopic,
  encryptJson,
  FRAME_MAGIC,
  hmacSign,
  hmacVerify,
} from '../src/sync/crypto-signal';

describe('FlightOS Direct Sync crypto & framing', () => {
  it('encrypts and decrypts signaling JSON with AES-256-GCM and rejects wrong keys', async () => {
    const k1 = await deriveAesKey('a'.repeat(64));
    const k2 = await deriveAesKey('b'.repeat(64));
    const ct = await encryptJson(k1, { type: 'offer', sdp: 'v=0...' });
    const pt = await decryptJson<{ type: string; sdp: string }>(k1, ct);
    expect(pt).toEqual({ type: 'offer', sdp: 'v=0...' });
    await expect(decryptJson(k2, ct)).rejects.toThrow();
  });

  it('signs and verifies HMAC-SHA256 session challenges and rejects tampered signatures', async () => {
    const secret = '0123456789abcdef'.repeat(4);
    const sig = await hmacSign(secret, 'mobile:dev-1:nonce-xyz');
    expect(await hmacVerify(secret, 'mobile:dev-1:nonce-xyz', sig)).toBe(true);
    expect(await hmacVerify(secret, 'mobile:dev-1:nonce-other', sig)).toBe(false);
    expect(await hmacVerify('f'.repeat(64), 'mobile:dev-1:nonce-xyz', sig)).toBe(false);
  });

  it('derives deterministic opaque topics for pairing bootstrap and device signaling', async () => {
    const t1 = await deriveSignalTopic('secret-1');
    const t2 = await deriveSignalTopic('secret-1');
    const t3 = await deriveSignalTopic('secret-2');
    expect(t1).toBe(t2);
    expect(t1).not.toBe(t3);
    expect(t1.startsWith('flightos/v1/')).toBe(true);

    const b1 = await derivePairBootstrap('ab12-cd34');
    const b2 = await derivePairBootstrap('AB12CD34');
    expect(b1.topic).toBe(b2.topic);
  });

  it('decodes valid FOS1 binary frames and rejects corrupt or truncated frames', () => {
    const buf = new ArrayBuffer(16 + 100);
    const dv = new DataView(buf);
    dv.setUint32(0, FRAME_MAGIC, true);
    dv.setBigUint64(4, 1024n, true);
    dv.setUint32(12, 100, true);
    expect(decodeBinaryFrame(buf)).toEqual({ offset: 1024, length: 100 });

    // Bad magic
    dv.setUint32(0, 0x12345678, true);
    expect(decodeBinaryFrame(buf)).toBeNull();

    // Truncated length
    dv.setUint32(0, FRAME_MAGIC, true);
    dv.setUint32(12, 500, true);
    expect(decodeBinaryFrame(buf)).toBeNull();
  });

  it('round-trips base64url pairing payloads', () => {
    const raw = JSON.stringify({ did: 'dev-1', dn: 'Máy tính Bay', ip: '192.168.1.5' });
    const enc = b64UrlEncode(raw);
    expect(enc).not.toContain('+');
    expect(enc).not.toContain('/');
    expect(enc).not.toContain('=');
    expect(b64UrlDecode(enc)).toBe(raw);
  });
});
