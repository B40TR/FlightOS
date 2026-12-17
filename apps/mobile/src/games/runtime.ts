import {
  deleteGameSave,
  getGameSave,
  listGameSaves,
  putGameSave,
  saveGameRecord,
} from '../storage/db';
import type { InstalledGameRecord } from '../types';

const PROTOCOL = 'flightos-sdk-v1';
const MAX_SAVE_BYTES = 2 * 1024 * 1024; // 2 MB per save slot

export interface GameRuntimeCallbacks {
  onExit: (updatedRecord: InstalledGameRecord) => void;
}

export function validateSdkMessage(
  msg: unknown,
  expectedToken: string
): { requestId: string; action: string; payload: Record<string, unknown> } | null {
  if (!msg || typeof msg !== 'object') return null;
  const m = msg as Record<string, unknown>;
  if (m.protocol !== PROTOCOL) return null;
  if (typeof m.token !== 'string' || m.token !== expectedToken) return null;
  if (typeof m.requestId !== 'string' || !m.requestId) return null;
  if (typeof m.action !== 'string' || !m.action) return null;
  const payload = m.payload && typeof m.payload === 'object' ? (m.payload as Record<string, unknown>) : {};
  return { requestId: m.requestId, action: m.action, payload };
}

export class FlightGameRuntime {
  private readonly root: HTMLElement;
  private readonly callbacks: GameRuntimeCallbacks;
  private activeGame: InstalledGameRecord | null = null;
  private iframe: HTMLIFrameElement | null = null;
  private sessionToken = '';
  private paused = false;
  private startedWallMs = 0;

  private readonly onMessageBound: (event: MessageEvent) => void;
  private readonly onVisibilityBound: () => void;
  private readonly onResizeBound: () => void;

  constructor(container: HTMLElement, callbacks: GameRuntimeCallbacks) {
    this.root = container;
    this.callbacks = callbacks;
    this.onMessageBound = (e) => void this.handleMessage(e);
    this.onVisibilityBound = () => {
      if (document.hidden && this.activeGame && !this.paused) {
        this.setPaused(true);
      }
    };
    this.onResizeBound = () => this.updateOrientationBanner();
  }

  public isRunning(): boolean {
    return this.activeGame !== null;
  }

  public launch(game: InstalledGameRecord): void {
    // Only one game may run at a time
    if (this.activeGame) {
      void this.exit();
    }

    if (!navigator.serviceWorker?.controller) {
      alert(
        'Service Worker chưa sẵn sàng điều khiển trang. Hãy tải lại ứng dụng một lần (khi có mạng hoặc từ Màn hình chính) rồi mở lại game.'
      );
      return;
    }

    this.activeGame = { ...game, lastPlayedAt: Date.now() };
    this.paused = false;
    this.startedWallMs = Date.now();
    this.sessionToken = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;

    const entryUrl = `./__flightos_game__/${encodeURIComponent(game.id)}/${encodeURIComponent(game.installDir)}/${game.manifest.entry}#flightos_token=${this.sessionToken}`;

    this.root.innerHTML = `
      <div class="gr-overlay" role="dialog" aria-label="Đang chạy game">
        <iframe
          class="gr-iframe"
          sandbox="allow-scripts allow-pointer-lock"
          allow="autoplay"
          referrerpolicy="no-referrer"
          src="${entryUrl}"
          title="${game.manifest.name.replace(/"/g, '')}"
        ></iframe>

        <div class="gr-rotate-banner hidden" id="gr-rotate-banner">
          <div style="font-size:16px;font-weight:800;color:var(--games);">Xoay ngang điện thoại</div>
          <div class="muted">Game này được thiết kế cho màn hình ngang (Landscape).</div>
        </div>

        <div class="gr-hud-pill">
          <button type="button" class="gr-hud-btn" id="gr-btn-pause">Tạm dừng</button>
          <button type="button" class="gr-hud-btn" id="gr-btn-restart">Chơi lại</button>
          <button type="button" class="gr-hud-btn gr-hud-exit" id="gr-btn-exit">Thoát</button>
        </div>
      </div>
    `;

    this.iframe = this.root.querySelector('.gr-iframe') as HTMLIFrameElement;
    document.body.classList.add('player-expanded-lock');

    window.addEventListener('message', this.onMessageBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    window.addEventListener('resize', this.onResizeBound);

    this.root.querySelector('#gr-btn-pause')?.addEventListener('click', () => {
      this.setPaused(!this.paused);
    });
    this.root.querySelector('#gr-btn-restart')?.addEventListener('click', () => {
      if (this.iframe) {
        this.iframe.src = entryUrl;
        this.paused = false;
        const btn = this.root.querySelector('#gr-btn-pause');
        if (btn) btn.textContent = 'Tạm dừng';
      }
    });
    this.root.querySelector('#gr-btn-exit')?.addEventListener('click', () => {
      void this.exit();
    });

    this.updateOrientationBanner();
  }

  public setPaused(nextPaused: boolean): void {
    this.paused = nextPaused;
    const btn = this.root.querySelector('#gr-btn-pause');
    if (btn) btn.textContent = nextPaused ? 'Tiếp tục' : 'Tạm dừng';
    this.postEvent(nextPaused ? 'pause' : 'resume');
  }

  public async exit(): Promise<void> {
    if (!this.activeGame) return;

    // Request pause/save before tearing down iframe
    this.postEvent('pause');
    await new Promise((r) => setTimeout(r, 120));

    const elapsedSec = Math.max(0, Math.round((Date.now() - this.startedWallMs) / 1000));
    const finished: InstalledGameRecord = {
      ...this.activeGame,
      playtimeSec: (this.activeGame.playtimeSec || 0) + elapsedSec,
      lastPlayedAt: Date.now(),
    };

    window.removeEventListener('message', this.onMessageBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    window.removeEventListener('resize', this.onResizeBound);

    if (this.iframe) {
      this.iframe.src = 'about:blank';
      this.iframe.remove();
      this.iframe = null;
    }
    this.root.innerHTML = '';
    this.activeGame = null;
    this.sessionToken = '';
    document.body.classList.remove('player-expanded-lock');

    await saveGameRecord(finished);
    this.callbacks.onExit(finished);
  }

  private updateOrientationBanner(): void {
    const banner = this.root.querySelector('#gr-rotate-banner');
    if (!banner || !this.activeGame) return;
    const needsLandscape = this.activeGame.manifest.orientation === 'landscape';
    const isPortrait = window.innerHeight > window.innerWidth;
    banner.classList.toggle('hidden', !(needsLandscape && isPortrait));
  }

  private postEvent(eventName: 'pause' | 'resume'): void {
    if (!this.iframe?.contentWindow) return;
    this.iframe.contentWindow.postMessage(
      { protocol: PROTOCOL, token: this.sessionToken, type: 'event', event: eventName },
      '*'
    );
  }

  private postResponse(requestId: string, ok: boolean, result?: unknown, error?: string): void {
    if (!this.iframe?.contentWindow) return;
    this.iframe.contentWindow.postMessage(
      { protocol: PROTOCOL, token: this.sessionToken, type: 'response', requestId, ok, result, error },
      '*'
    );
  }

  private async handleMessage(event: MessageEvent): Promise<void> {
    if (!this.activeGame || !this.iframe || event.source !== this.iframe.contentWindow) {
      return;
    }
    const req = validateSdkMessage(event.data, this.sessionToken);
    if (!req) return;

    // CRITICAL ISOLATION: ALWAYS bind operations to this.activeGame.id (NEVER trust payload.gameId)
    const gameId = this.activeGame.id;
    const saveVersion = this.activeGame.manifest.saveVersion || 1;

    try {
      if (req.action === 'ready') {
        this.activeGame.runtimeVerifiedAt = Date.now();
        await saveGameRecord(this.activeGame);
        this.postResponse(req.requestId, true, {
          hosted: true,
          sdkVersion: 1,
          settings: { reducedEffects: false, targetFPS: this.activeGame.manifest.recommendedFPS || 30, muted: false },
          capabilities: { offline: true, touch: navigator.maxTouchPoints > 0, dpr: Math.min(window.devicePixelRatio || 1, 2) },
        });
        return;
      }

      if (req.action === 'save') {
        const slot = String(req.payload.slot || 'auto').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'auto';
        const serialized = JSON.stringify(req.payload.data ?? null);
        if (serialized.length > MAX_SAVE_BYTES) {
          this.postResponse(req.requestId, false, undefined, 'Save payload exceeds 2 MB limit.');
          return;
        }
        const savedAt = Date.now();
        await putGameSave({
          key: `${gameId}::${slot}`,
          gameId,
          slot,
          saveVersion,
          savedAt,
          sizeBytes: serialized.length,
          data: req.payload.data ?? null,
        });
        this.postResponse(req.requestId, true, { ok: true, slot, savedAt });
        return;
      }

      if (req.action === 'load') {
        const slot = String(req.payload.slot || 'auto').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'auto';
        const row = await getGameSave(gameId, slot);
        this.postResponse(req.requestId, true, row ? row.data : null);
        return;
      }

      if (req.action === 'listSaves') {
        const rows = await listGameSaves(gameId);
        this.postResponse(
          req.requestId,
          true,
          rows.map((r) => ({ slot: r.slot, savedAt: r.savedAt, saveVersion: r.saveVersion, sizeBytes: r.sizeBytes }))
        );
        return;
      }

      if (req.action === 'deleteSave') {
        const slot = String(req.payload.slot || 'auto').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'auto';
        await deleteGameSave(gameId, slot);
        this.postResponse(req.requestId, true, { ok: true });
        return;
      }

      if (req.action === 'getSettings') {
        this.postResponse(req.requestId, true, {
          reducedEffects: false,
          targetFPS: this.activeGame.manifest.recommendedFPS || 30,
          muted: false,
        });
        return;
      }

      if (req.action === 'getCapabilities') {
        this.postResponse(req.requestId, true, {
          offline: true,
          touch: navigator.maxTouchPoints > 0,
          dpr: Math.min(window.devicePixelRatio || 1, 2),
        });
        return;
      }

      if (req.action === 'reportAchievement') {
        const achId = String(req.payload.id || '').slice(0, 64);
        if (achId) {
          const list = new Set(this.activeGame.achievements || []);
          list.add(achId);
          this.activeGame.achievements = Array.from(list);
          await saveGameRecord(this.activeGame);
        }
        this.postResponse(req.requestId, true, { ok: true, id: achId });
        return;
      }

      if (req.action === 'exit') {
        this.postResponse(req.requestId, true, { ok: true });
        void this.exit();
        return;
      }

      this.postResponse(req.requestId, false, undefined, `Unknown SDK action: ${req.action}`);
    } catch (err) {
      this.postResponse(req.requestId, false, undefined, err instanceof Error ? err.message : String(err));
    }
  }
}
