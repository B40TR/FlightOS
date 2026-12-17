import {
  deleteGameSave,
  getGameSave,
  listGameSaves,
  putGameSave,
  saveGameRecord,
} from '../storage/db';
import type { InstalledGameRecord } from '../types';
import { listGameFiles } from './game-installer';
import sandboxLoaderSource from './sandbox-loader.js?raw';

const PROTOCOL = 'flightos-sdk-v1';
const MAX_SAVE_BYTES = 2 * 1024 * 1024; // 2 MB per save slot
const FAB_POS_KEY = 'flightos_fab_pos';
const FAB_SIZE = 44;
const DRAG_THRESHOLD_PX = 8;

export interface FabPosition {
  xRatio: number;
  yRatio: number;
}

export function clampFabCoords(
  x: number,
  y: number,
  vw: number,
  vh: number,
  insets = { top: 8, right: 8, bottom: 8, left: 8 }
): { x: number; y: number } {
  const minX = insets.left;
  const maxX = Math.max(minX, vw - FAB_SIZE - insets.right);
  const minY = insets.top;
  const maxY = Math.max(minY, vh - FAB_SIZE - insets.bottom);
  return {
    x: Math.round(Math.min(maxX, Math.max(minX, x))),
    y: Math.round(Math.min(maxY, Math.max(minY, y))),
  };
}

export interface GameRuntimeCallbacks {
  onExit: (updatedRecord: InstalledGameRecord) => void;
}

/**
 * The game iframe starts as this tiny document. Its loader asks the host for the
 * game files, then builds the game page from blob: URLs inside the sandbox.
 * (A sandboxed iframe without allow-same-origin is not controlled by the Service
 * Worker, so it cannot load ./__flightos_game__/ URLs directly.)
 */
export function buildLoaderSrcdoc(): string {
  const script = sandboxLoaderSource.replace(/<\/script/gi, '<\\/script');
  return (
    '<!DOCTYPE html><html><head><meta charset="utf-8">' +
    '<style>html,body{margin:0;height:100%;background:#0B0D12;}</style>' +
    `</head><body><script>${script}</script></body></html>`
  );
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
  private menuOpen = false;
  private startedWallMs = 0;
  private fabPos: FabPosition = { xRatio: 0.96, yRatio: 0.1 };

  private readonly onMessageBound: (event: MessageEvent) => void;
  private readonly onVisibilityBound: () => void;
  private readonly onResizeBound: () => void;

  constructor(container: HTMLElement, callbacks: GameRuntimeCallbacks) {
    this.root = container;
    this.callbacks = callbacks;
    this.fabPos = this.loadFabPosition();
    this.onMessageBound = (e) => void this.handleMessage(e);
    this.onVisibilityBound = () => {
      if (document.hidden && this.activeGame && !this.paused) {
        this.setPaused(true);
      }
    };
    this.onResizeBound = () => {
      this.updateOrientationBanner();
      this.applyFabPosition();
    };
  }

  public isRunning(): boolean {
    return this.activeGame !== null;
  }

  public launch(game: InstalledGameRecord): void {
    // Only one game may run at a time
    if (this.activeGame) {
      void this.exit();
    }

    this.activeGame = { ...game, lastPlayedAt: Date.now() };
    this.paused = false;
    this.startedWallMs = Date.now();
    this.sessionToken = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;

    this.root.innerHTML = `
      <div class="gr-overlay" role="dialog" aria-label="Đang chạy game">
        <iframe
          class="gr-iframe"
          sandbox="allow-scripts allow-pointer-lock"
          allow="autoplay"
          referrerpolicy="no-referrer"
          title="${game.manifest.name.replace(/"/g, '')}"
        ></iframe>

        <div class="gr-rotate-banner hidden" id="gr-rotate-banner">
          <div style="font-size:16px;font-weight:800;color:var(--games);">Xoay ngang điện thoại</div>
          <div class="muted">Game này được thiết kế cho màn hình ngang (Landscape).</div>
        </div>

        <div class="gr-menu-backdrop hidden" id="gr-menu-backdrop"></div>

        <div class="gr-fab-layer" aria-label="Điều khiển FlightOS">
          <button
            type="button"
            class="gr-fab-btn"
            id="gr-fab-btn"
            aria-label="Menu FlightOS"
            aria-expanded="false"
          >
            <span class="gr-fab-dot">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 13.5L3 11l1.5-1.5 7 .5 5-5.5c1.5-1.5 4-1.5 3.5.5L14 11l1 8-1.5 1.5-3-7-3 3v2.5L6 20l-.5-2.5L3 17l1.5-1.5H7z"/></svg>
            </span>
          </button>

          <div class="gr-fab-menu hidden" id="gr-fab-menu" role="menu">
            <button type="button" class="gr-menu-item" id="gr-btn-resume" role="menuitem">Tiếp tục</button>
            <button type="button" class="gr-menu-item" id="gr-btn-pause" role="menuitem">Tạm dừng</button>
            <button type="button" class="gr-menu-item" id="gr-btn-restart" role="menuitem">Chơi lại</button>
            <button type="button" class="gr-menu-item gr-menu-exit" id="gr-btn-exit" role="menuitem">Thoát game</button>
          </div>
        </div>
      </div>
    `;

    this.iframe = this.root.querySelector('.gr-iframe') as HTMLIFrameElement;
    this.iframe.srcdoc = buildLoaderSrcdoc();
    document.body.classList.add('player-expanded-lock');

    window.addEventListener('message', this.onMessageBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    window.addEventListener('resize', this.onResizeBound);

    this.menuOpen = false;
    this.bindFloatingControls();
    this.applyFabPosition();
    this.updateOrientationBanner();
  }

  public setPaused(nextPaused: boolean): void {
    this.paused = nextPaused;
    const pauseBtn = this.root.querySelector('#gr-btn-pause') as HTMLButtonElement | null;
    if (pauseBtn) pauseBtn.disabled = nextPaused;
    this.postEvent(nextPaused ? 'pause' : 'resume');
  }

  private setMenuOpen(open: boolean): void {
    this.menuOpen = open;
    const fab = this.root.querySelector('#gr-fab-btn') as HTMLButtonElement | null;
    const menu = this.root.querySelector('#gr-fab-menu') as HTMLElement | null;
    const backdrop = this.root.querySelector('#gr-menu-backdrop') as HTMLElement | null;
    if (fab) {
      fab.setAttribute('aria-expanded', String(open));
      fab.classList.toggle('is-open', open);
    }
    if (menu) menu.classList.toggle('hidden', !open);
    if (backdrop) backdrop.classList.toggle('hidden', !open);
    if (open) this.positionMenuNearFab();
  }

  private loadFabPosition(): FabPosition {
    try {
      const raw = window.localStorage.getItem(FAB_POS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FabPosition>;
        if (typeof parsed.xRatio === 'number' && typeof parsed.yRatio === 'number') {
          return {
            xRatio: Math.min(1, Math.max(0, parsed.xRatio)),
            yRatio: Math.min(1, Math.max(0, parsed.yRatio)),
          };
        }
      }
    } catch {
      // ignore storage errors
    }
    return { xRatio: 0.96, yRatio: 0.1 };
  }

  private saveFabPosition(): void {
    try {
      window.localStorage.setItem(FAB_POS_KEY, JSON.stringify(this.fabPos));
    } catch {
      // ignore storage errors
    }
  }

  private getSafeInsets(): { top: number; right: number; bottom: number; left: number } {
    const cs = getComputedStyle(document.documentElement);
    const px = (name: string) => Math.max(8, parseFloat(cs.getPropertyValue(name)) || 0);
    return {
      top: px('--safe-top') + 4,
      right: px('--safe-right') + 4,
      bottom: px('--safe-bottom') + 4,
      left: px('--safe-left') + 4,
    };
  }

  private applyFabPosition(): void {
    const fab = this.root.querySelector('#gr-fab-btn') as HTMLElement | null;
    if (!fab) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const insets = this.getSafeInsets();
    const usableW = Math.max(1, vw - FAB_SIZE - insets.left - insets.right);
    const usableH = Math.max(1, vh - FAB_SIZE - insets.top - insets.bottom);
    const clamped = clampFabCoords(
      insets.left + this.fabPos.xRatio * usableW,
      insets.top + this.fabPos.yRatio * usableH,
      vw,
      vh,
      insets
    );
    fab.style.left = `${clamped.x}px`;
    fab.style.top = `${clamped.y}px`;
    if (this.menuOpen) this.positionMenuNearFab();
  }

  private positionMenuNearFab(): void {
    const fab = this.root.querySelector('#gr-fab-btn') as HTMLElement | null;
    const menu = this.root.querySelector('#gr-fab-menu') as HTMLElement | null;
    if (!fab || !menu) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const insets = this.getSafeInsets();
    const fabX = parseFloat(fab.style.left) || 0;
    const fabY = parseFloat(fab.style.top) || 0;
    const menuW = 164;
    const menuH = 186;

    const placeLeft = fabX + FAB_SIZE / 2 > vw / 2;
    const placeAbove = fabY + FAB_SIZE + 8 + menuH > vh - insets.bottom;

    const left = placeLeft
      ? Math.max(insets.left, fabX + FAB_SIZE - menuW)
      : Math.min(vw - menuW - insets.right, fabX);
    const top = placeAbove
      ? Math.max(insets.top, fabY - menuH - 8)
      : Math.min(vh - menuH - insets.bottom, fabY + FAB_SIZE + 8);

    menu.style.left = `${Math.round(left)}px`;
    menu.style.top = `${Math.round(top)}px`;
  }

  private bindFloatingControls(): void {
    const fab = this.root.querySelector('#gr-fab-btn') as HTMLElement | null;
    const backdrop = this.root.querySelector('#gr-menu-backdrop') as HTMLElement | null;
    if (!fab) return;

    let activePointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let originLeft = 0;
    let originTop = 0;
    let moved = false;

    fab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      originLeft = parseFloat(fab.style.left) || 0;
      originTop = parseFloat(fab.style.top) || 0;
      moved = false;
      fab.setPointerCapture(e.pointerId);
    });

    fab.addEventListener('pointermove', (e) => {
      if (activePointerId !== e.pointerId) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) {
        moved = true;
        fab.classList.add('is-dragging');
        if (this.menuOpen) this.setMenuOpen(false);
      }
      if (!moved) return;
      const insets = this.getSafeInsets();
      const clamped = clampFabCoords(
        originLeft + dx,
        originTop + dy,
        window.innerWidth,
        window.innerHeight,
        insets
      );
      fab.style.left = `${clamped.x}px`;
      fab.style.top = `${clamped.y}px`;
    });

    const finishPointer = (e: PointerEvent, cancelled: boolean) => {
      if (activePointerId !== e.pointerId) return;
      activePointerId = null;
      fab.classList.remove('is-dragging');
      if (fab.hasPointerCapture(e.pointerId)) {
        fab.releasePointerCapture(e.pointerId);
      }
      if (moved) {
        const insets = this.getSafeInsets();
        const curX = parseFloat(fab.style.left) || 0;
        const curY = parseFloat(fab.style.top) || 0;
        const usableW = Math.max(1, window.innerWidth - FAB_SIZE - insets.left - insets.right);
        const usableH = Math.max(1, window.innerHeight - FAB_SIZE - insets.top - insets.bottom);
        this.fabPos = {
          xRatio: Math.min(1, Math.max(0, (curX - insets.left) / usableW)),
          yRatio: Math.min(1, Math.max(0, (curY - insets.top) / usableH)),
        };
        this.saveFabPosition();
      } else if (!cancelled) {
        this.setMenuOpen(!this.menuOpen);
      }
    };

    fab.addEventListener('pointerup', (e) => finishPointer(e, false));
    fab.addEventListener('pointercancel', (e) => finishPointer(e, true));

    backdrop?.addEventListener('click', () => this.setMenuOpen(false));

    this.root.querySelector('#gr-btn-resume')?.addEventListener('click', () => {
      if (this.paused) this.setPaused(false);
      this.setMenuOpen(false);
    });
    this.root.querySelector('#gr-btn-pause')?.addEventListener('click', () => {
      this.setPaused(true);
    });
    this.root.querySelector('#gr-btn-restart')?.addEventListener('click', () => {
      if (this.iframe) {
        this.iframe.srcdoc = buildLoaderSrcdoc();
        this.paused = false;
        const pauseBtn = this.root.querySelector('#gr-btn-pause') as HTMLButtonElement | null;
        if (pauseBtn) pauseBtn.disabled = false;
      }
      this.setMenuOpen(false);
    });
    this.root.querySelector('#gr-btn-exit')?.addEventListener('click', () => {
      this.setMenuOpen(false);
      void this.exit();
    });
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
      this.iframe.removeAttribute('srcdoc');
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

  private async sendGameFiles(): Promise<void> {
    const game = this.activeGame;
    const frame = this.iframe;
    if (!game || !frame?.contentWindow) return;
    try {
      const files = await listGameFiles(game.id, game.installDir);
      if (this.activeGame !== game || this.iframe !== frame || !frame.contentWindow) return;
      frame.contentWindow.postMessage(
        { protocol: PROTOCOL, type: 'load', token: this.sessionToken, entry: game.manifest.entry, files },
        '*'
      );
    } catch (err) {
      console.error('[FlightOS] Could not read game files from storage:', err);
      alert('Không đọc được tệp game trong bộ nhớ. Hãy cài lại game này.');
      void this.exit();
    }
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
    const data = event.data as Record<string, unknown> | null;
    if (data && typeof data === 'object' && data.protocol === PROTOCOL && data.type === 'loader-ready') {
      await this.sendGameFiles();
      return;
    }
    if (data && typeof data === 'object' && data.protocol === PROTOCOL && data.type === 'loader-error') {
      console.error('[FlightOS] Game loader error:', data.error);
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
