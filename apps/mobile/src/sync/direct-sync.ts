import {
  installGamePackage,
  uninstallGame,
} from '../games/game-installer';
import {
  deleteVideoRecord,
  getKV,
  listGameRecords,
  listGameSaves,
  listVideoRecords,
  putGameSave,
  saveGameRecord,
  saveVideoRecord,
  setKV,
} from '../storage/db';
import {
  deleteOPFSFile,
  getOPFSFile,
  getStorageEstimate,
  OpfsStreamWriter,
} from '../storage/opfs';
import type { GameSaveRecord, VideoRecord } from '../types';
import {
  b64UrlDecode,
  b64UrlEncode,
  connectEncryptedSignal,
  decodeBinaryFrame,
  deriveAesKey,
  derivePairBootstrap,
  deriveSignalTopic,
  hmacSign,
  hmacVerify,
  randomHex,
  type SignalHandle,
} from './crypto-signal';

export const FLIGHTOS_MOBILE_VERSION = '0.3.0-direct-sync';
const KV_PAIRED_DESKTOPS = 'flightos_paired_desktops';
const KV_PARTIAL_CHECKPOINTS = 'flightos_sync_checkpoints';
const BLOCK_SIZE_DEFAULT = 4 * 1024 * 1024;

export interface PairedDesktop {
  deviceId: string;
  desktopId: string;
  desktopName: string;
  pairingSecret: string;
  lanIp: string;
  stunPort: number;
  pairedAt: number;
  lastConnectedAt: number | null;
}

export interface PartialCheckpoint {
  transferId: string;
  kind: 'video' | 'game';
  fileName: string;
  title: string;
  sizeBytes: number;
  rootHash: string;
  blockSize: number;
  tempName: string;
  receivedBytes: number;
  updatedAt: number;
  durationSec?: number | null;
  subtitleVtt?: string | null;
  subtitleLabel?: string | null;
}

export type SyncConnectionState =
  | 'disconnected'
  | 'signaling'
  | 'connecting'
  | 'authenticating'
  | 'connected'
  | 'error';

export type TransferStage =
  | 'idle'
  | 'preparing'
  | 'transferring'
  | 'verifying'
  | 'installing'
  | 'completed'
  | 'interrupted'
  | 'failed'
  | 'cancelled';

export interface ActiveMobileTransfer {
  transferId: string;
  kind: 'video' | 'game';
  title: string;
  fileName: string;
  stage: TransferStage;
  receivedBytes: number;
  totalBytes: number;
  speedBytesPerSec: number;
  etaSec: number | null;
  percent: number;
  startedAt: number;
  detail: string;
}

export interface SyncDiagnostics {
  connectionState: SyncConnectionState;
  iceState: string;
  signalingBroker: string;
  localStun: string;
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  lastError: string;
  lifecycleNote: string;
}

export interface PendingPairBundle {
  deviceId: string;
  desktopId: string;
  desktopName: string;
  pairingSecret: string;
  lanIp: string;
  stunPort: number;
  sessionId?: string;
}

export interface DirectSyncCallbacks {
  onStateChange: () => void;
  onLibraryUpdated: () => Promise<void>;
  onConfirmAction: (message: string) => Promise<boolean>;
  onToast: (message: string) => void;
}

interface IncomingTransferCtx {
  transferId: string;
  kind: 'video' | 'game';
  fileName: string;
  title: string;
  sizeBytes: number;
  rootHash: string;
  blockSize: number;
  tempName: string;
  durationSec: number | null;
  subtitleVtt: string | null;
  subtitleLabel: string | null;
  writer: OpfsStreamWriter;
  startedAt: number;
  resumeOffset: number;
  receivedBytes: number;
  lastAckMs: number;
  lastCheckpointBytes: number;
  aborted: boolean;
}

function guessMobileDeviceName(): string {
  const ua = navigator.userAgent || '';
  if (/iPhone/i.test(ua)) return 'iPhone (FlightOS)';
  if (/iPad/i.test(ua)) return 'iPad (FlightOS)';
  if (/Android/i.test(ua)) return 'Android (FlightOS)';
  return 'Mobile Browser (FlightOS)';
}

function safeExt(fileName: string, fallback: string): string {
  const ext = (fileName.split('.').pop() || fallback).replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  return ext || fallback;
}

export class DirectSyncClient {
  private callbacks: DirectSyncCallbacks;
  public pairedDesktops: PairedDesktop[] = [];
  public activeDesktop: PairedDesktop | null = null;
  public connectionState: SyncConnectionState = 'disconnected';
  public activeTransfer: ActiveMobileTransfer | null = null;
  public checkpoints: PartialCheckpoint[] = [];
  public wakeLockEnabled = true;
  public diagnostics: SyncDiagnostics = {
    connectionState: 'disconnected',
    iceState: 'new',
    signalingBroker: '',
    localStun: '',
    wakeLockSupported: 'wakeLock' in navigator,
    wakeLockActive: false,
    lastError: '',
    lifecycleNote: '',
  };

  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private sig: SignalHandle | null = null;
  private authenticated = false;
  private currentTransfer: IncomingTransferCtx | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private wakeLockSentinel: any = null;
  private pendingPairSessionId: string | null = null;

  constructor(callbacks: DirectSyncCallbacks) {
    this.callbacks = callbacks;
    this.setupLifecycleHandlers();
  }

  async init(): Promise<PendingPairBundle | null> {
    this.pairedDesktops = (await getKV<PairedDesktop[]>(KV_PAIRED_DESKTOPS)) ?? [];
    this.checkpoints = (await getKV<PartialCheckpoint[]>(KV_PARTIAL_CHECKPOINTS)) ?? [];

    // Check URL hash for QR pairing payload (#pair=...)
    const hash = window.location.hash || '';
    if (hash.startsWith('#pair=')) {
      const encoded = hash.slice('#pair='.length);
      try {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      } catch {
        // ignore history error
      }
      const parsed = this.parseManualPairPayload(encoded);
      if (parsed) {
        return parsed;
      }
    }

    // Auto-reconnect to last paired desktop if online
    if (this.pairedDesktops.length > 0 && navigator.onLine) {
      void this.connectToDesktop(this.pairedDesktops[0], true);
    }

    return null;
  }

  private setupLifecycleHandlers(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        if (this.currentTransfer && !this.currentTransfer.aborted) {
          this.diagnostics.lifecycleNote =
            'Ứng dụng chuyển sang nền / khóa màn hình — đã lưu điểm khôi phục để tiếp tục khi mở lại.';
          void this.flushActiveCheckpoint();
          this.notify();
        }
        this.releaseWakeLock();
      } else if (document.visibilityState === 'visible') {
        if (this.currentTransfer && !this.currentTransfer.aborted && this.wakeLockEnabled) {
          void this.acquireWakeLock();
        }
        if (
          this.activeDesktop &&
          (this.connectionState === 'disconnected' || this.connectionState === 'error') &&
          navigator.onLine
        ) {
          this.diagnostics.lifecycleNote = 'Ứng dụng đã mở lại — đang tự kết nối lại với Desktop...';
          this.notify();
          void this.connectToDesktop(this.activeDesktop, true);
        }
      }
    });

    window.addEventListener('pagehide', () => {
      if (this.currentTransfer && !this.currentTransfer.aborted) {
        void this.flushActiveCheckpoint();
      }
      this.releaseWakeLock();
    });
  }

  private notify(): void {
    this.diagnostics.connectionState = this.connectionState;
    this.callbacks.onStateChange();
  }

  private async savePairedDesktops(): Promise<void> {
    await setKV(KV_PAIRED_DESKTOPS, this.pairedDesktops);
  }

  private async saveCheckpoints(): Promise<void> {
    await setKV(KV_PARTIAL_CHECKPOINTS, this.checkpoints);
  }

  private async acquireWakeLock(): Promise<void> {
    if (!this.wakeLockEnabled || !('wakeLock' in navigator)) return;
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.wakeLockSentinel = await (navigator as any).wakeLock.request('screen');
      this.diagnostics.wakeLockActive = true;
      this.wakeLockSentinel.addEventListener('release', () => {
        this.diagnostics.wakeLockActive = false;
        this.notify();
      });
      this.notify();
    } catch {
      this.diagnostics.wakeLockActive = false;
    }
  }

  private releaseWakeLock(): void {
    if (this.wakeLockSentinel) {
      try {
        void this.wakeLockSentinel.release();
      } catch {
        // ignore
      }
      this.wakeLockSentinel = null;
    }
    this.diagnostics.wakeLockActive = false;
  }

  parseManualPairPayload(rawInput: string): PendingPairBundle | null {
    try {
      let cleaned = rawInput.trim();
      const idx = cleaned.indexOf('#pair=');
      if (idx !== -1) cleaned = cleaned.slice(idx + 6);
      const jsonText = cleaned.startsWith('{') ? cleaned : b64UrlDecode(cleaned);
      const obj = JSON.parse(jsonText) as Record<string, unknown>;
      const deviceId = String(obj.did || obj.deviceId || '');
      const desktopId = String(obj.dt || obj.desktopId || '');
      const desktopName = String(obj.dn || obj.desktopName || 'FlightOS Desktop');
      const pairingSecret = String(obj.sec || obj.pairingSecret || '');
      const lanIp = String(obj.ip || obj.lanIp || '');
      const stunPort = Number(obj.sp || obj.stunPort || 8767);
      const sessionId = obj.sid ? String(obj.sid) : undefined;
      if (!deviceId || !pairingSecret || pairingSecret.length < 32) return null;
      return { deviceId, desktopId, desktopName, pairingSecret, lanIp, stunPort, sessionId };
    } catch {
      return null;
    }
  }

  async pairWithShortCode(shortCode: string): Promise<PendingPairBundle> {
    const clean = shortCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 6) {
      throw new Error('Mã ghép đôi không hợp lệ (cần 8 ký tự, ví dụ: AB12-CD34).');
    }
    const { topic, key } = await derivePairBootstrap(clean);
    return new Promise<PendingPairBundle>((resolve, reject) => {
      let done = false;
      let handle: SignalHandle | null = null;
      const timer = window.setTimeout(() => {
        if (!done) {
          done = true;
          handle?.close();
          reject(new Error('Không nhận được phản hồi từ Desktop. Hãy kiểm tra mã ghép đôi và đảm bảo Desktop đang mở màn hình ghép đôi.'));
        }
      }, 15000);

      connectEncryptedSignal(topic, key, (msg) => {
        if (done) return;
        if (msg.type === 'pair_bundle' && msg.bundle) {
          const b = msg.bundle as Record<string, unknown>;
          const parsed = this.parseManualPairPayload(JSON.stringify(b));
          if (parsed) {
            done = true;
            window.clearTimeout(timer);
            handle?.close();
            resolve(parsed);
          }
        }
      })
        .then(async (h) => {
          handle = h;
          await h.publish({ type: 'pair_request', deviceName: guessMobileDeviceName(), ts: Date.now() });
        })
        .catch((err) => {
          if (!done) {
            done = true;
            window.clearTimeout(timer);
            reject(err);
          }
        });
    });
  }

  async approveAndSavePairing(bundle: PendingPairBundle): Promise<PairedDesktop> {
    const record: PairedDesktop = {
      deviceId: bundle.deviceId,
      desktopId: bundle.desktopId,
      desktopName: bundle.desktopName,
      pairingSecret: bundle.pairingSecret,
      lanIp: bundle.lanIp,
      stunPort: bundle.stunPort,
      pairedAt: Date.now(),
      lastConnectedAt: null,
    };
    this.pendingPairSessionId = bundle.sessionId ?? null;
    this.pairedDesktops = [
      record,
      ...this.pairedDesktops.filter((d) => d.deviceId !== record.deviceId),
    ];
    await this.savePairedDesktops();
    this.notify();
    await this.connectToDesktop(record, false);
    return record;
  }

  async forgetDesktop(deviceId: string): Promise<void> {
    if (this.activeDesktop?.deviceId === deviceId) {
      this.disconnect();
    }
    this.pairedDesktops = this.pairedDesktops.filter((d) => d.deviceId !== deviceId);
    await this.savePairedDesktops();
    this.notify();
  }

  disconnect(): void {
    this.authenticated = false;
    if (this.currentTransfer && !this.currentTransfer.aborted) {
      void this.flushActiveCheckpoint();
      if (this.activeTransfer) {
        this.activeTransfer.stage = 'interrupted';
        this.activeTransfer.detail = 'Kết nối bị gián đoạn — sẽ tự tiếp tục khi kết nối lại.';
      }
    }
    this.releaseWakeLock();
    try {
      this.dc?.close();
    } catch {
      // ignore
    }
    try {
      this.pc?.close();
    } catch {
      // ignore
    }
    this.sig?.close();
    this.dc = null;
    this.pc = null;
    this.sig = null;
    this.connectionState = 'disconnected';
    this.diagnostics.iceState = 'closed';
    this.notify();
  }

  async connectToDesktop(desktop: PairedDesktop, silent = false): Promise<void> {
    this.disconnect();
    this.activeDesktop = desktop;
    this.connectionState = 'signaling';
    this.diagnostics.lastError = '';
    this.diagnostics.localStun = desktop.lanIp && desktop.stunPort ? `stun:${desktop.lanIp}:${desktop.stunPort}` : 'host/mDNS only';
    this.notify();

    try {
      const key = await deriveAesKey(desktop.pairingSecret);
      const topic = await deriveSignalTopic(desktop.pairingSecret);
      const clientNonce = randomHex(12);

      const handleOffer = async (offerSdp: RTCSessionDescriptionInit, lanIp?: string, stunPort?: number) => {
        if (lanIp) desktop.lanIp = lanIp;
        if (stunPort) desktop.stunPort = stunPort;
        this.connectionState = 'connecting';
        this.notify();

        const iceServers: RTCIceServer[] = [];
        if (desktop.lanIp && desktop.stunPort) {
          iceServers.push({ urls: `stun:${desktop.lanIp}:${desktop.stunPort}` });
        }
        const pc = new RTCPeerConnection({ iceServers });
        this.pc = pc;
        this.attachPeerHandlers(pc, desktop);

        await pc.setRemoteDescription(offerSdp);
        const iceDone = new Promise<void>((res) => {
          const t = window.setTimeout(res, 2500);
          pc.onicegatheringstatechange = () => {
            if (pc.iceGatheringState === 'complete') {
              window.clearTimeout(t);
              res();
            }
          };
        });
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await iceDone;

        await this.sig?.publish({
          type: 'answer',
          deviceId: desktop.deviceId,
          sdp: pc.localDescription,
          deviceName: guessMobileDeviceName(),
          flightosVersion: FLIGHTOS_MOBILE_VERSION,
          sessionId: this.pendingPairSessionId,
          ts: Date.now(),
        });
      };

      const sig = await connectEncryptedSignal(topic, key, (msg) => {
        if (msg.type === 'offer' && msg.sdp && msg.deviceId === desktop.deviceId) {
          void handleOffer(
            msg.sdp as RTCSessionDescriptionInit,
            typeof msg.lanIp === 'string' ? msg.lanIp : undefined,
            typeof msg.stunPort === 'number' ? msg.stunPort : undefined
          ).catch((err) => {
            this.connectionState = 'error';
            this.diagnostics.lastError = err instanceof Error ? err.message : String(err);
            this.notify();
          });
        }
      });
      this.sig = sig;
      this.diagnostics.signalingBroker = sig.brokerUrl;

      // Announce Mobile presence so Desktop immediately sends a fresh WebRTC offer
      await sig.publish({
        type: 'mobile_hello',
        deviceId: desktop.deviceId,
        deviceName: guessMobileDeviceName(),
        flightosVersion: FLIGHTOS_MOBILE_VERSION,
        sessionId: this.pendingPairSessionId,
        nonce: clientNonce,
        ts: Date.now(),
      });
      this.notify();
    } catch (err) {
      this.connectionState = 'error';
      this.diagnostics.lastError = err instanceof Error ? err.message : String(err);
      if (!silent) {
        this.callbacks.onToast(`Không thể kết nối: ${this.diagnostics.lastError}`);
      }
      this.notify();
    }
  }

  /** 100% Offline fallback: accept a pasted SDP Offer code and return an Answer code to paste on Desktop. */
  async createOfflineAnswer(desktop: PairedDesktop, encodedOffer: string): Promise<string> {
    this.disconnect();
    this.activeDesktop = desktop;
    this.connectionState = 'connecting';
    this.notify();

    const parsed = JSON.parse(b64UrlDecode(encodedOffer)) as { sdp: RTCSessionDescriptionInit; ip?: string; sp?: number };
    const iceServers: RTCIceServer[] = [];
    const ip = parsed.ip || desktop.lanIp;
    const sp = parsed.sp || desktop.stunPort;
    if (ip && sp) iceServers.push({ urls: `stun:${ip}:${sp}` });

    const pc = new RTCPeerConnection({ iceServers });
    this.pc = pc;
    this.attachPeerHandlers(pc, desktop);

    await pc.setRemoteDescription(parsed.sdp);
    const iceDone = new Promise<void>((res) => {
      const t = window.setTimeout(res, 2500);
      pc.onicegatheringstatechange = () => {
        if (pc.iceGatheringState === 'complete') {
          window.clearTimeout(t);
          res();
        }
      };
    });
    const ans = await pc.createAnswer();
    await pc.setLocalDescription(ans);
    await iceDone;
    return b64UrlEncode(JSON.stringify({ sdp: pc.localDescription, deviceName: guessMobileDeviceName(), ver: FLIGHTOS_MOBILE_VERSION }));
  }

  private attachPeerHandlers(pc: RTCPeerConnection, desktop: PairedDesktop): void {
    pc.oniceconnectionstatechange = () => {
      this.diagnostics.iceState = pc.iceConnectionState;
      if (pc.iceConnectionState === 'disconnected' || pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
        if (this.connectionState === 'connected') {
          this.handleUnexpectedDisconnect();
        }
      }
      this.notify();
    };

    pc.ondatachannel = (ev) => {
      const dc = ev.channel;
      dc.binaryType = 'arraybuffer';
      this.dc = dc;

      dc.onopen = () => {
        this.connectionState = 'authenticating';
        this.authenticated = false;
        this.notify();
      };

      dc.onclose = () => {
        if (this.connectionState === 'connected' || this.connectionState === 'authenticating') {
          this.handleUnexpectedDisconnect();
        }
      };

      dc.onerror = () => {
        this.diagnostics.lastError = 'Lỗi kênh dữ liệu WebRTC DataChannel.';
        this.notify();
      };

      dc.onmessage = (mev) => {
        if (typeof mev.data === 'string') {
          void this.handleControlMessage(desktop, mev.data);
        } else if (mev.data instanceof ArrayBuffer) {
          this.handleBinaryChunk(mev.data);
        }
      };
    };
  }

  private handleUnexpectedDisconnect(): void {
    this.authenticated = false;
    if (this.currentTransfer && !this.currentTransfer.aborted) {
      void this.flushActiveCheckpoint();
      if (this.activeTransfer) {
        this.activeTransfer.stage = 'interrupted';
        this.activeTransfer.detail = 'Mất kết nối giữa chừng — giữ nguyên phần đã tải để tiếp tục.';
      }
    }
    this.releaseWakeLock();
    this.connectionState = 'disconnected';
    this.notify();
  }

  private sendJson(obj: Record<string, unknown>): void {
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(JSON.stringify(obj));
    }
  }

  private async handleControlMessage(desktop: PairedDesktop, raw: string): Promise<void> {
    let msg: Record<string, unknown>;
    try {
      msg = JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return;
    }

    const type = String(msg.type || '');

    // Step 1: Challenge-response session authentication before ANY other command is accepted
    if (type === 'auth_challenge') {
      const nonce = String(msg.nonce || '');
      const desktopSig = String(msg.desktopSig || '');
      const validDesktop = await hmacVerify(desktop.pairingSecret, `desktop:${desktop.deviceId}:${nonce}`, desktopSig);
      if (!validDesktop) {
        this.sendJson({ type: 'auth_error', reason: 'Desktop authentication failed' });
        this.disconnect();
        return;
      }
      const mobileSig = await hmacSign(desktop.pairingSecret, `mobile:${desktop.deviceId}:${nonce}`);
      this.sendJson({
        type: 'auth_response',
        deviceId: desktop.deviceId,
        nonce,
        mobileSig,
        deviceName: guessMobileDeviceName(),
        flightosVersion: FLIGHTOS_MOBILE_VERSION,
        sessionId: this.pendingPairSessionId,
      });
      return;
    }

    if (type === 'auth_ok') {
      this.authenticated = true;
      this.pendingPairSessionId = null;
      this.connectionState = 'connected';
      this.diagnostics.lastError = '';
      this.diagnostics.lifecycleNote = '';
      desktop.lastConnectedAt = Date.now();
      await this.savePairedDesktops();
      this.callbacks.onToast(`Đã kết nối trực tiếp với ${desktop.desktopName}`);
      this.notify();
      // Proactively send current inventory
      await this.sendInventory();
      return;
    }

    if (type === 'auth_error') {
      this.diagnostics.lastError = String(msg.reason || 'Thiết bị bị từ chối hoặc đã thu hồi quyền.');
      this.callbacks.onToast(this.diagnostics.lastError);
      this.disconnect();
      return;
    }

    if (!this.authenticated) {
      this.sendJson({ type: 'auth_error', reason: 'Unauthenticated session' });
      return;
    }

    if (type === 'inventory_request') {
      await this.sendInventory();
      return;
    }

    if (type === 'transfer_offer') {
      await this.handleTransferOffer(msg);
      return;
    }

    if (type === 'transfer_complete') {
      await this.handleTransferComplete(String(msg.transferId || ''));
      return;
    }

    if (type === 'transfer_cancel') {
      await this.cancelActiveTransfer(false);
      return;
    }

    if (type === 'delete_video_request') {
      await this.handleDeleteVideoRequest(String(msg.requestId || ''), String(msg.videoId || ''), String(msg.title || ''));
      return;
    }

    if (type === 'uninstall_game_request') {
      await this.handleUninstallGameRequest(
        String(msg.requestId || ''),
        String(msg.gameId || ''),
        String(msg.name || ''),
        msg.keepSaves !== false
      );
      return;
    }

    if (type === 'backup_saves_request') {
      const reqId = String(msg.requestId || '');
      const gameId = String(msg.gameId || '');
      const saves = await listGameSaves(gameId);
      this.sendJson({ type: 'backup_saves_response', requestId: reqId, gameId, saves });
      return;
    }

    if (type === 'restore_saves_request') {
      const reqId = String(msg.requestId || '');
      const gameId = String(msg.gameId || '');
      const saves = Array.isArray(msg.saves) ? (msg.saves as GameSaveRecord[]) : [];
      const ok = await this.callbacks.onConfirmAction(
        `Khôi phục ${saves.length} bản lưu game "${gameId}" từ Desktop?`
      );
      if (!ok) {
        this.sendJson({ type: 'restore_saves_response', requestId: reqId, ok: false, error: 'Người dùng đã hủy' });
        return;
      }
      for (const s of saves) {
        if (s && s.gameId === gameId && s.slot) {
          await putGameSave({ ...s, key: `${gameId}::${s.slot}` });
        }
      }
      this.sendJson({ type: 'restore_saves_response', requestId: reqId, ok: true, count: saves.length });
      this.callbacks.onToast(`Đã khôi phục ${saves.length} bản lưu cho ${gameId}.`);
    }
  }

  private async sendInventory(): Promise<void> {
    const [vids, gms, est] = await Promise.all([
      listVideoRecords(),
      listGameRecords(),
      getStorageEstimate(),
    ]);
    const readyVideos = vids.filter((v) => v.importState === 'Ready');
    const readyGames = gms.filter((g) => g.installState === 'Ready');
    const videoBytes = readyVideos.reduce((s, v) => s + (v.sizeBytes || 0), 0);
    const gameBytes = readyGames.reduce((s, g) => s + (g.totalBytes || 0), 0);

    this.sendJson({
      type: 'inventory_response',
      deviceName: guessMobileDeviceName(),
      flightosVersion: FLIGHTOS_MOBILE_VERSION,
      storage: {
        supported: est.supported,
        quotaBytes: est.quotaBytes,
        usageBytes: est.usageBytes,
        remainingBytes: est.remainingBytes,
        flightosBytes: videoBytes + gameBytes,
      },
      videoCount: readyVideos.length,
      gameCount: readyGames.length,
      videos: readyVideos.map((v) => ({
        id: v.id,
        title: v.title,
        fileName: v.fileName,
        sizeBytes: v.sizeBytes,
        durationSec: v.durationSec,
        contentHash: v.contentHash || null,
        watched: v.watched,
        offlineVerifiedAt: v.offlineVerifiedAt || v.addedAt,
      })),
      games: readyGames.map((g) => ({
        id: g.id,
        name: g.manifest.name,
        version: g.manifest.version,
        totalBytes: g.totalBytes,
        fileCount: g.fileCount,
        contentHash: g.contentHash || null,
        runtimeVerifiedAt: g.runtimeVerifiedAt || null,
      })),
    });
  }

  private async handleTransferOffer(msg: Record<string, unknown>): Promise<void> {
    const transferId = String(msg.transferId || '');
    const kind = msg.kind === 'game' ? 'game' : 'video';
    const fileName = String(msg.fileName || '');
    const title = String(msg.title || fileName);
    const sizeBytes = Number(msg.sizeBytes || 0);
    const rootHash = String(msg.rootHash || '');
    const blockSize = Number(msg.blockSize || BLOCK_SIZE_DEFAULT);
    const gameId = msg.gameId ? String(msg.gameId) : null;
    const gameVersion = msg.version ? String(msg.version) : null;

    if (!transferId || !fileName || sizeBytes <= 0 || !rootHash) {
      this.sendJson({ type: 'transfer_reject', transferId, reason: 'invalid_metadata', message: 'Thiếu thông tin tệp hợp lệ.' });
      return;
    }

    // 1) Duplicate prevention via stable content hash (and game ID + version)
    if (kind === 'video') {
      const existingVideos = await listVideoRecords();
      const dup = existingVideos.find(
        (v) => v.importState === 'Ready' && v.contentHash && v.contentHash === rootHash
      );
      if (dup && dup.opfsPath && (await getOPFSFile(dup.opfsPath))) {
        this.sendJson({
          type: 'transfer_already_installed',
          transferId,
          kind,
          existingId: dup.id,
          message: 'Video đã có sẵn trên thiết bị và đã xác minh ngoại tuyến.',
        });
        return;
      }
    } else {
      const existingGames = await listGameRecords();
      const dup = existingGames.find(
        (g) =>
          g.installState === 'Ready' &&
          ((g.contentHash && g.contentHash === rootHash) ||
            (gameId && gameVersion && g.id === gameId && g.manifest.version === gameVersion))
      );
      if (dup) {
        this.sendJson({
          type: 'transfer_already_installed',
          transferId,
          kind,
          existingId: dup.id,
          message: `Game ${dup.manifest.name} v${dup.manifest.version} đã được cài đặt sẵn.`,
        });
        return;
      }
    }

    // 2) Storage availability check (where supported)
    const est = await getStorageEstimate();
    if (est.supported && est.remainingBytes !== null && est.remainingBytes < sizeBytes + 16 * 1024 * 1024) {
      this.sendJson({
        type: 'transfer_reject',
        transferId,
        reason: 'insufficient_storage',
        message: 'Không đủ dung lượng trống trên thiết bị cho tệp này.',
        remainingBytes: est.remainingBytes,
      });
      return;
    }

    // 3) Check for resumable partial checkpoint matching exact rootHash & size
    const existingCp = this.checkpoints.find(
      (c) => c.rootHash === rootHash && c.sizeBytes === sizeBytes && c.kind === kind
    );
    const tempName = existingCp ? existingCp.tempName : `__part_${transferId.replace(/[^a-zA-Z0-9_-]/g, '')}.tmp`;
    const requestedResume = existingCp ? existingCp.receivedBytes : 0;

    try {
      const writer = new OpfsStreamWriter();
      const actualResume = await writer.open(tempName, requestedResume);

      this.currentTransfer = {
        transferId,
        kind,
        fileName,
        title,
        sizeBytes,
        rootHash,
        blockSize,
        tempName,
        durationSec: typeof msg.durationSec === 'number' ? msg.durationSec : null,
        subtitleVtt: typeof msg.subtitleVtt === 'string' ? msg.subtitleVtt : null,
        subtitleLabel: typeof msg.subtitleLabel === 'string' ? msg.subtitleLabel : null,
        writer,
        startedAt: performance.now(),
        resumeOffset: actualResume,
        receivedBytes: actualResume,
        lastAckMs: 0,
        lastCheckpointBytes: actualResume,
        aborted: false,
      };

      this.activeTransfer = {
        transferId,
        kind,
        title,
        fileName,
        stage: 'transferring',
        receivedBytes: actualResume,
        totalBytes: sizeBytes,
        speedBytesPerSec: 0,
        etaSec: null,
        percent: sizeBytes > 0 ? Math.min(100, (actualResume / sizeBytes) * 100) : 0,
        startedAt: Date.now(),
        detail: actualResume > 0 ? 'Đang tiếp tục từ điểm khôi phục...' : 'Đang nhận dữ liệu trực tiếp vào OPFS...',
      };

      await this.acquireWakeLock();
      this.notify();

      this.sendJson({
        type: 'transfer_accept',
        transferId,
        resumeOffset: actualResume,
      });
    } catch (err) {
      this.sendJson({
        type: 'transfer_reject',
        transferId,
        reason: 'opfs_open_failed',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  private handleBinaryChunk(buf: ArrayBuffer): void {
    const ctx = this.currentTransfer;
    if (!ctx || ctx.aborted) return;
    const hdr = decodeBinaryFrame(buf);
    if (!hdr) return;

    // Zero-copy transfer directly to OPFS Worker
    ctx.writer.writeChunk(hdr.offset, buf, 16, hdr.length);
    const endPos = hdr.offset + hdr.length;
    if (endPos > ctx.receivedBytes) {
      ctx.receivedBytes = endPos;
    }

    const now = performance.now();
    if (now - ctx.lastAckMs >= 350 || ctx.receivedBytes >= ctx.sizeBytes) {
      ctx.lastAckMs = now;
      const elapsedSec = Math.max((now - ctx.startedAt) / 1000, 0.05);
      const sessionBytes = Math.max(0, ctx.receivedBytes - ctx.resumeOffset);
      const speed = sessionBytes / elapsedSec;
      const remaining = Math.max(0, ctx.sizeBytes - ctx.receivedBytes);
      const eta = speed > 0 ? remaining / speed : null;

      if (this.activeTransfer) {
        this.activeTransfer.receivedBytes = ctx.receivedBytes;
        this.activeTransfer.speedBytesPerSec = speed;
        this.activeTransfer.etaSec = eta;
        this.activeTransfer.percent = Math.min(100, (ctx.receivedBytes / ctx.sizeBytes) * 100);
        this.activeTransfer.detail = 'Đang ghi trực tiếp vào bộ nhớ ngoại tuyến...';
      }
      this.sendJson({
        type: 'transfer_progress_ack',
        transferId: ctx.transferId,
        receivedBytes: ctx.receivedBytes,
        totalBytes: ctx.sizeBytes,
        speedBytesPerSec: Math.round(speed),
        stage: 'transferring',
      });
      this.notify();
    }

    // Save resume checkpoint every 4 MB
    if (ctx.receivedBytes - ctx.lastCheckpointBytes >= 4 * 1024 * 1024) {
      ctx.lastCheckpointBytes = ctx.receivedBytes;
      void this.flushActiveCheckpoint();
    }
  }

  private async flushActiveCheckpoint(): Promise<void> {
    const ctx = this.currentTransfer;
    if (!ctx || ctx.aborted) return;
    try {
      const flushedSize = await ctx.writer.flush();
      const cp: PartialCheckpoint = {
        transferId: ctx.transferId,
        kind: ctx.kind,
        fileName: ctx.fileName,
        title: ctx.title,
        sizeBytes: ctx.sizeBytes,
        rootHash: ctx.rootHash,
        blockSize: ctx.blockSize,
        tempName: ctx.tempName,
        receivedBytes: Math.min(flushedSize, ctx.receivedBytes),
        updatedAt: Date.now(),
        durationSec: ctx.durationSec,
        subtitleVtt: ctx.subtitleVtt,
        subtitleLabel: ctx.subtitleLabel,
      };
      this.checkpoints = [
        cp,
        ...this.checkpoints.filter((c) => c.rootHash !== cp.rootHash),
      ].slice(0, 10);
      await this.saveCheckpoints();
    } catch {
      // ignore flush error during teardown
    }
  }

  private async removeCheckpointByHash(rootHash: string): Promise<void> {
    this.checkpoints = this.checkpoints.filter((c) => c.rootHash !== rootHash);
    await this.saveCheckpoints();
  }

  private async handleTransferComplete(transferId: string): Promise<void> {
    const ctx = this.currentTransfer;
    if (!ctx || ctx.transferId !== transferId || ctx.aborted) return;

    try {
      if (this.activeTransfer) {
        this.activeTransfer.stage = 'verifying';
        this.activeTransfer.percent = 100;
        this.activeTransfer.detail = 'Đang xác minh toàn vẹn SHA-256...';
      }
      this.sendJson({ type: 'transfer_progress_ack', transferId, receivedBytes: ctx.sizeBytes, totalBytes: ctx.sizeBytes, stage: 'verifying' });
      this.notify();

      if (ctx.kind === 'video') {
        const videoId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        const targetOpfsName = `${videoId}.${safeExt(ctx.fileName, 'mp4')}`;
        const fin = await ctx.writer.finalize(ctx.sizeBytes, ctx.rootHash, ctx.blockSize, targetOpfsName);
        ctx.writer.dispose();

        // Final readability check
        const stored = await getOPFSFile(fin.fileName);
        if (!stored || stored.size !== ctx.sizeBytes) {
          await deleteOPFSFile(fin.fileName);
          throw new Error('Không thể đọc lại tệp video sau khi ghi vào OPFS.');
        }

        const durationMs = Math.max(1, Math.round(performance.now() - ctx.startedAt));
        const throughputMbps = ctx.sizeBytes / (1024 * 1024) / (durationMs / 1000);
        const now = Date.now();
        const record: VideoRecord = {
          id: videoId,
          title: ctx.title,
          fileName: ctx.fileName,
          mimeType: 'video/mp4',
          sizeBytes: ctx.sizeBytes,
          importedSizeBytes: fin.size,
          storageMode: 'opfs-sync-worker',
          opfsPath: fin.fileName,
          importState: 'Ready',
          importDurationMs: durationMs,
          importThroughputMbps: throughputMbps,
          durationSec: ctx.durationSec,
          width: null,
          height: null,
          codecInfo: null,
          currentTimeSec: 0,
          playbackRate: 1,
          watched: false,
          addedAt: now,
          lastPlayedAt: null,
          subtitleVtt: ctx.subtitleVtt ?? undefined,
          subtitleLabel: ctx.subtitleLabel ?? undefined,
          offlineVerifiedAt: now,
          contentHash: fin.rootHash,
        };
        await saveVideoRecord(record);
        await this.removeCheckpointByHash(ctx.rootHash);

        this.currentTransfer = null;
        this.releaseWakeLock();
        if (this.activeTransfer) {
          this.activeTransfer.stage = 'completed';
          this.activeTransfer.detail = 'Đã lưu & xác minh — sẵn sàng xem ngoại tuyến!';
        }
        this.sendJson({ type: 'transfer_verified', transferId, kind: 'video', installedId: videoId, rootHash: fin.rootHash });
        await this.callbacks.onLibraryUpdated();
        await this.sendInventory();
        this.callbacks.onToast(`Đã nhận video "${ctx.title}" — sẵn sàng phát ngoại tuyến!`);
        this.notify();
      } else {
        // Direct Game Installation: verify archive in OPFS, then pass to existing secure installGamePackage()
        const fin = await ctx.writer.finalize(ctx.sizeBytes, ctx.rootHash, ctx.blockSize, null);
        ctx.writer.dispose();

        if (this.activeTransfer) {
          this.activeTransfer.stage = 'installing';
          this.activeTransfer.detail = 'Đang giải nén & kiểm tra gói game an toàn...';
        }
        this.sendJson({ type: 'transfer_progress_ack', transferId, receivedBytes: ctx.sizeBytes, totalBytes: ctx.sizeBytes, stage: 'installing' });
        this.notify();

        const tempFile = await getOPFSFile(fin.fileName);
        if (!tempFile) {
          throw new Error('Không đọc được gói game tạm từ OPFS.');
        }
        // Preserve original .flightgame filename so installGamePackage validates extension properly
        const namedFile = new File([tempFile], ctx.fileName, { type: 'application/octet-stream' });
        const installed = await installGamePackage(
          namedFile,
          (p) => {
            if (this.activeTransfer) {
              this.activeTransfer.detail = `Đang cài đặt: ${p.currentFile} (${p.percent}%)`;
              this.notify();
            }
          },
          // User already initiated Install/Update from trusted paired Desktop
          async () => true
        );
        // Save contentHash on installed record for duplicate prevention
        installed.contentHash = fin.rootHash;
        await saveGameRecord(installed);

        // Clean up temporary .flightgame package
        await deleteOPFSFile(fin.fileName);
        await this.removeCheckpointByHash(ctx.rootHash);

        this.currentTransfer = null;
        this.releaseWakeLock();
        if (this.activeTransfer) {
          this.activeTransfer.stage = 'completed';
          this.activeTransfer.detail = `Đã cài đặt ${installed.manifest.name} v${installed.manifest.version}!`;
        }
        this.sendJson({
          type: 'transfer_verified',
          transferId,
          kind: 'game',
          installedId: installed.id,
          version: installed.manifest.version,
          rootHash: fin.rootHash,
        });
        await this.callbacks.onLibraryUpdated();
        await this.sendInventory();
        this.callbacks.onToast(`Đã cài đặt game "${installed.manifest.name}" — sẵn sàng chơi ngoại tuyến!`);
        this.notify();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (this.currentTransfer) {
        try {
          await this.currentTransfer.writer.abort(false);
          this.currentTransfer.writer.dispose();
        } catch {
          // ignore
        }
        await this.removeCheckpointByHash(this.currentTransfer.rootHash);
        this.currentTransfer = null;
      }
      this.releaseWakeLock();
      if (this.activeTransfer) {
        this.activeTransfer.stage = 'failed';
        this.activeTransfer.detail = msg;
      }
      this.sendJson({ type: 'transfer_error', transferId, error: msg });
      this.callbacks.onToast(`Lỗi truyền tệp: ${msg}`);
      this.notify();
    }
  }

  async cancelActiveTransfer(notifyPeer = true): Promise<void> {
    const ctx = this.currentTransfer;
    if (!ctx) return;
    ctx.aborted = true;
    await ctx.writer.abort(false);
    ctx.writer.dispose();
    await this.removeCheckpointByHash(ctx.rootHash);
    this.currentTransfer = null;
    this.releaseWakeLock();
    if (this.activeTransfer) {
      this.activeTransfer.stage = 'cancelled';
      this.activeTransfer.detail = 'Đã hủy và dọn sạch tệp tạm.';
    }
    if (notifyPeer) {
      this.sendJson({ type: 'transfer_cancel', transferId: ctx.transferId });
    }
    this.notify();
  }

  async clearCheckpoint(rootHash: string): Promise<void> {
    const cp = this.checkpoints.find((c) => c.rootHash === rootHash);
    if (cp) {
      await deleteOPFSFile(cp.tempName);
    }
    await this.removeCheckpointByHash(rootHash);
    this.notify();
  }

  private async handleDeleteVideoRequest(requestId: string, videoId: string, title: string): Promise<void> {
    const ok = await this.callbacks.onConfirmAction(
      `Desktop yêu cầu xóa video "${title || videoId}" khỏi FlightOS trên thiết bị này?`
    );
    if (!ok) {
      this.sendJson({ type: 'delete_video_result', requestId, ok: false, error: 'Người dùng từ chối' });
      return;
    }
    const vids = await listVideoRecords();
    const rec = vids.find((v) => v.id === videoId);
    if (rec?.opfsPath) {
      await deleteOPFSFile(rec.opfsPath);
    }
    await deleteVideoRecord(videoId);
    await this.callbacks.onLibraryUpdated();
    await this.sendInventory();
    this.sendJson({ type: 'delete_video_result', requestId, ok: true, videoId });
    this.callbacks.onToast(`Đã xóa video "${title || videoId}".`);
  }

  private async handleUninstallGameRequest(
    requestId: string,
    gameId: string,
    name: string,
    keepSaves: boolean
  ): Promise<void> {
    const saveNote = keepSaves ? ' (giữ lại bản lưu game)' : ' (XÓA CẢ bản lưu game)';
    const ok = await this.callbacks.onConfirmAction(
      `Desktop yêu cầu gỡ cài đặt game "${name || gameId}"${saveNote}?`
    );
    if (!ok) {
      this.sendJson({ type: 'uninstall_game_result', requestId, ok: false, error: 'Người dùng từ chối' });
      return;
    }
    await uninstallGame(gameId, keepSaves);
    await this.callbacks.onLibraryUpdated();
    await this.sendInventory();
    this.sendJson({ type: 'uninstall_game_result', requestId, ok: true, gameId });
    this.callbacks.onToast(`Đã gỡ cài đặt game "${name || gameId}".`);
  }
}
