import { PlayerGestureController } from './gestures';
import { formatDuration } from '../utils/format';
import { ICONS } from '../utils/icons';
import { convertSrtToVtt } from '../utils/subtitles';
import type { AppSettings, PlaybackMetrics, VideoRecord } from '../types';

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
const SLEEP_OPTIONS = [
  { label: 'Tắt', minutes: 0 },
  { label: '15 phút', minutes: 15 },
  { label: '30 phút', minutes: 30 },
  { label: '45 phút', minutes: 45 },
  { label: '60 phút', minutes: 60 },
  { label: 'Hết video này', minutes: -1 },
];

export interface VideoPlayerCallbacks {
  onProgressSave: (videoId: string, patch: Partial<VideoRecord>) => void;
  onMetricsUpdate: (metrics: Partial<PlaybackMetrics>) => void;
  onClose?: () => void;
  onRequestNext?: (currentId: string) => void;
  onRequestPrev?: (currentId: string) => void;
}

export class FlightVideoPlayer {
  private readonly root: HTMLElement;
  private readonly callbacks: VideoPlayerCallbacks;
  private settings: AppSettings;

  private readonly overlayRoot: HTMLElement;
  private readonly videoEl: HTMLVideoElement;
  private readonly gestureLayer: HTMLElement;
  private readonly controlsOverlay: HTMLElement;
  private readonly seekInput: HTMLInputElement;
  private readonly timeCurrentEl: HTMLElement;
  private readonly timeRemSpeedEl: HTMLElement;
  private readonly playBtn: HTMLButtonElement;
  private readonly seekBackBtn: HTMLButtonElement;
  private readonly seekFwdBtn: HTMLButtonElement;
  private readonly speedBtn: HTMLButtonElement;
  private readonly subBtn: HTMLButtonElement;
  private readonly fitBtn: HTMLButtonElement;
  private readonly sleepBtn: HTMLButtonElement;
  private readonly lockBtn: HTMLButtonElement;
  private readonly titleEl: HTMLElement;
  private readonly holdPill: HTMLElement;
  private readonly seekPillLeft: HTMLElement;
  private readonly seekPillRight: HTMLElement;
  private readonly errorBanner: HTMLElement;
  private readonly quickMenu: HTMLElement;
  private readonly subFileInput: HTMLInputElement;

  private gestures!: PlayerGestureController;
  private currentRecord: VideoRecord | null = null;
  private currentObjectUrl: string | null = null;
  private currentSubUrl: string | null = null;
  private controlsVisible = true;
  private controlsLocked = false;
  private isFillMode = false;
  private isScrubbing = false;
  private hideControlsTimer: ReturnType<typeof setTimeout> | null = null;
  private sleepTimer: ReturnType<typeof setTimeout> | null = null;
  private sleepModeMinutes = 0; // 0=off, -1=end of video, >0=minutes
  private lastSavedTime = -1;
  private lastSaveWallMs = 0;
  private loadStartMs = 0;
  private firstFrameRecorded = false;
  private pendingResumeSec = 0;

  constructor(container: HTMLElement, settings: AppSettings, callbacks: VideoPlayerCallbacks) {
    this.root = container;
    this.settings = settings;
    this.callbacks = callbacks;

    this.root.innerHTML = `
      <div class="vp-overlay hidden" role="dialog" aria-label="Trình phát video">
        <div class="vp-stage">
          <video class="vp-video" playsinline webkit-playsinline preload="metadata"></video>
          <div class="vp-gesture-layer" aria-label="Bề mặt cử chỉ trình phát"></div>

          <div class="vp-hold-pill hidden" aria-live="polite">2x khi giữ tay</div>
          <div class="vp-seek-pill vp-seek-left hidden" aria-live="polite">−10s</div>
          <div class="vp-seek-pill vp-seek-right hidden" aria-live="polite">+10s</div>
          <div class="vp-error-banner hidden"></div>

          <div class="vp-controls" data-visible="true">
            <div class="vp-top">
              <button type="button" class="vp-circle-btn" data-role="back" aria-label="Quay lại">${ICONS.back}</button>
              <div class="vp-title">Chưa chọn video</div>
              <button type="button" class="vp-circle-btn" data-role="more" title="Tùy chọn nâng cao" aria-label="Tùy chọn">⋯</button>
              <button type="button" class="vp-circle-btn" data-role="lock" aria-label="Khóa điều khiển">${ICONS.unlock}</button>
            </div>

            <div class="vp-center">
              <button type="button" class="vp-seek-circle" data-role="seek-back" aria-label="Lùi">−${settings.seekStepSec}</button>
              <button type="button" class="vp-play-circle" data-role="play" aria-label="Phát hoặc tạm dừng">${ICONS.play}</button>
              <button type="button" class="vp-seek-circle" data-role="seek-fwd" aria-label="Tới">+${settings.seekStepSec}</button>
            </div>

            <div class="vp-bottom-pill">
              <input type="range" class="vp-seek-bar" data-role="seek" min="0" max="100" step="0.1" value="0" aria-label="Thanh thời gian" />
              <div class="vp-bottom-row">
                <div class="vp-time-group">
                  <span class="vp-time-mono" data-role="time-current">0:00 / 0:00</span>
                  <span class="vp-time-rem" data-role="time-rem-speed"></span>
                </div>
                <div class="vp-actions-row">
                  <button type="button" class="vp-text-btn" data-role="speed">Tốc độ 1x</button>
                  <button type="button" class="vp-text-btn" data-role="sub">Phụ đề</button>
                  <button type="button" class="vp-text-btn" data-role="fit">Vừa khung</button>
                  <button type="button" class="vp-text-btn" data-role="sleep">Hẹn giờ ngủ</button>
                </div>
              </div>
            </div>
          </div>

          <div class="vp-quick-menu hidden" data-role="quick-menu"></div>
          <input type="file" class="hidden" data-role="sub-file" accept=".vtt,.srt,text/vtt,text/plain" />
        </div>
      </div>
    `;

    this.overlayRoot = this.root.querySelector('.vp-overlay') as HTMLElement;
    this.videoEl = this.root.querySelector('.vp-video') as HTMLVideoElement;
    this.gestureLayer = this.root.querySelector('.vp-gesture-layer') as HTMLElement;
    this.controlsOverlay = this.root.querySelector('.vp-controls') as HTMLElement;
    this.seekInput = this.root.querySelector('[data-role="seek"]') as HTMLInputElement;
    this.timeCurrentEl = this.root.querySelector('[data-role="time-current"]') as HTMLElement;
    this.timeRemSpeedEl = this.root.querySelector('[data-role="time-rem-speed"]') as HTMLElement;
    this.playBtn = this.root.querySelector('[data-role="play"]') as HTMLButtonElement;
    this.seekBackBtn = this.root.querySelector('[data-role="seek-back"]') as HTMLButtonElement;
    this.seekFwdBtn = this.root.querySelector('[data-role="seek-fwd"]') as HTMLButtonElement;
    this.speedBtn = this.root.querySelector('[data-role="speed"]') as HTMLButtonElement;
    this.subBtn = this.root.querySelector('[data-role="sub"]') as HTMLButtonElement;
    this.fitBtn = this.root.querySelector('[data-role="fit"]') as HTMLButtonElement;
    this.sleepBtn = this.root.querySelector('[data-role="sleep"]') as HTMLButtonElement;
    this.lockBtn = this.root.querySelector('[data-role="lock"]') as HTMLButtonElement;
    this.titleEl = this.root.querySelector('.vp-title') as HTMLElement;
    this.holdPill = this.root.querySelector('.vp-hold-pill') as HTMLElement;
    this.seekPillLeft = this.root.querySelector('.vp-seek-left') as HTMLElement;
    this.seekPillRight = this.root.querySelector('.vp-seek-right') as HTMLElement;
    this.errorBanner = this.root.querySelector('.vp-error-banner') as HTMLElement;
    this.quickMenu = this.root.querySelector('[data-role="quick-menu"]') as HTMLElement;
    this.subFileInput = this.root.querySelector('[data-role="sub-file"]') as HTMLInputElement;

    // Preserve audio pitch where supported
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const v = this.videoEl as any;
    if ('preservesPitch' in v) v.preservesPitch = true;
    if ('webkitPreservesPitch' in v) v.webkitPreservesPitch = true;

    this.initGestureController();
    this.bindEvents();
  }

  public updateSettings(next: AppSettings): void {
    this.settings = next;
    this.seekBackBtn.textContent = `−${next.seekStepSec}`;
    this.seekFwdBtn.textContent = `+${next.seekStepSec}`;
    this.holdPill.textContent = `${next.holdSpeedRate}x khi giữ tay`;
    this.gestures.dispose();
    this.initGestureController();
  }

  public isOpen(): boolean {
    return !this.overlayRoot.classList.contains('hidden');
  }

  public loadFile(file: File, record: VideoRecord): void {
    this.releaseCurrentMedia();
    this.currentRecord = record;
    this.pendingResumeSec = record.currentTimeSec > 1 ? record.currentTimeSec : 0;
    this.lastSavedTime = record.currentTimeSec;
    this.firstFrameRecorded = false;
    this.loadStartMs = performance.now();

    this.errorBanner.classList.add('hidden');
    this.errorBanner.textContent = '';
    this.titleEl.textContent = record.title;
    this.overlayRoot.classList.remove('hidden');
    document.body.classList.add('player-expanded-lock');

    const url = URL.createObjectURL(file);
    this.currentObjectUrl = url;
    this.videoEl.src = url;

    const initialRate = this.settings.rememberPlaybackRate
      ? record.playbackRate || this.settings.defaultPlaybackRate || 1
      : 1;
    this.videoEl.playbackRate = initialRate;
    this.speedBtn.textContent = `Tốc độ ${initialRate}x`;

    // Restore persisted external subtitle if present
    if (record.subtitleVtt) {
      this.attachSubtitleTrack(record.subtitleVtt, record.subtitleLabel || 'Phụ đề');
    }

    this.videoEl.load();
    this.setControlsVisible(true);

    this.callbacks.onMetricsUpdate({
      playbackError: null,
      timeToFirstFrameMs: null,
    });

    void this.videoEl.play().catch(() => {
      this.setControlsVisible(true);
    });
  }

  public close(): void {
    this.releaseCurrentMedia();
    this.clearSleepTimer();
    this.closeQuickMenu();
    this.overlayRoot.classList.add('hidden');
    document.body.classList.remove('player-expanded-lock');
    this.callbacks.onClose?.();
  }

  public releaseCurrentMedia(): void {
    this.flushProgress(true);
    this.gestures.handleCancel();
    this.videoEl.pause();
    this.videoEl.removeAttribute('src');
    this.clearSubtitleTrack();
    this.videoEl.load();
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.currentRecord = null;
  }

  public async runSeekTest(): Promise<{ ok: boolean; detail: string }> {
    if (!this.videoEl.src || !Number.isFinite(this.videoEl.duration) || this.videoEl.duration < 2) {
      return { ok: false, detail: 'Cần mở video dài >= 2 giây trước khi thử tua.' };
    }
    const dur = this.videoEl.duration;
    const targetNearEnd = Math.max(0, Math.min(dur - 1.5, dur * 0.85));
    const originalTime = this.videoEl.currentTime;

    const measureSeek = (target: number): Promise<number> =>
      new Promise((resolve, reject) => {
        const start = performance.now();
        const timeout = window.setTimeout(() => {
          cleanup();
          reject(new Error(`Tua tới ${formatDuration(target)} quá thời gian (>8s)`));
        }, 8000);
        const onSeeked = () => {
          cleanup();
          resolve(Math.round(performance.now() - start));
        };
        const onError = () => {
          cleanup();
          reject(new Error('Lỗi video khi thử tua'));
        };
        const cleanup = () => {
          window.clearTimeout(timeout);
          this.videoEl.removeEventListener('seeked', onSeeked);
          this.videoEl.removeEventListener('error', onError);
        };
        this.videoEl.addEventListener('seeked', onSeeked, { once: true });
        this.videoEl.addEventListener('error', onError, { once: true });
        this.videoEl.currentTime = target;
      });

    try {
      const nearEndMs = await measureSeek(targetNearEnd);
      const backMs = await measureSeek(originalTime);
      const detail = `Tua 85%: ${nearEndMs} ms | Quay lại: ${backMs} ms`;
      this.callbacks.onMetricsUpdate({ seekTestResult: detail, seekTestStatus: 'PASS' });
      return { ok: true, detail };
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      this.callbacks.onMetricsUpdate({ seekTestResult: detail, seekTestStatus: 'FAIL' });
      return { ok: false, detail };
    }
  }

  private initGestureController(): void {
    this.gestures = new PlayerGestureController(
      {
        onSingleTap: () => {
          if (!this.quickMenu.classList.contains('hidden')) {
            this.closeQuickMenu();
            return;
          }
          if (this.controlsLocked) {
            this.setControlsVisible(true);
            this.scheduleControlsHide();
            return;
          }
          this.setControlsVisible(!this.controlsVisible);
        },
        onDoubleTapSeek: (side, accumulatedSec, deltaSec) => {
          if (this.controlsLocked) return;
          this.seekBy(deltaSec);
          this.showSeekFeedback(side, accumulatedSec);
        },
        onSeekBurstEnd: () => {
          this.seekPillLeft.classList.add('hidden');
          this.seekPillRight.classList.add('hidden');
        },
        onHoldSpeedStart: (targetRate) => {
          if (this.controlsLocked || !this.videoEl.src) return;
          this.videoEl.playbackRate = targetRate;
          this.holdPill.textContent = `${targetRate}x khi giữ tay`;
          this.holdPill.classList.remove('hidden');
        },
        onHoldSpeedEnd: (restoreRate) => {
          this.videoEl.playbackRate = restoreRate;
          this.speedBtn.textContent = `Tốc độ ${restoreRate}x`;
          this.holdPill.classList.add('hidden');
          this.updateTimeLabels(this.videoEl.currentTime, this.videoEl.duration || 0);
        },
        getCurrentPlaybackRate: () => this.videoEl.playbackRate || 1,
      },
      {
        seekStepSec: this.settings.seekStepSec,
        holdSpeedRate: this.settings.holdSpeedRate,
      }
    );
  }

  private bindEvents(): void {
    this.gestureLayer.addEventListener('contextmenu', (e) => e.preventDefault());
    this.gestureLayer.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const rect = this.gestureLayer.getBoundingClientRect();
      this.gestures.handlePointerDown(e.pointerId, e.clientX, e.clientY, rect.left, rect.width);
    });
    this.gestureLayer.addEventListener('pointermove', (e) => {
      this.gestures.handlePointerMove(e.pointerId, e.clientX, e.clientY);
    });
    this.gestureLayer.addEventListener('pointerup', (e) => {
      this.gestures.handlePointerUp(e.pointerId);
    });
    this.gestureLayer.addEventListener('pointercancel', () => this.gestures.handleCancel());
    this.gestureLayer.addEventListener('touchcancel', () => this.gestures.handleCancel());

    window.addEventListener('blur', () => this.gestures.handleCancel());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.gestures.handleCancel();
        this.flushProgress(true);
      }
    });
    window.addEventListener('pagehide', () => {
      this.gestures.handleCancel();
      this.flushProgress(true);
    });

    this.root.querySelector('[data-role="back"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });

    this.playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.controlsLocked || !this.videoEl.src) return;
      if (this.videoEl.paused) {
        void this.videoEl.play().catch(() => {});
      } else {
        this.videoEl.pause();
      }
    });

    this.seekBackBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.controlsLocked) this.seekBy(-this.settings.seekStepSec);
    });
    this.seekFwdBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.controlsLocked) this.seekBy(this.settings.seekStepSec);
    });

    this.lockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.controlsLocked = !this.controlsLocked;
      this.lockBtn.innerHTML = this.controlsLocked ? ICONS.lock : ICONS.unlock;
      this.controlsOverlay.classList.toggle('vp-locked', this.controlsLocked);
      this.closeQuickMenu();
    });

    this.fitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isFillMode = !this.isFillMode;
      this.videoEl.style.objectFit = this.isFillMode ? 'cover' : 'contain';
      this.fitBtn.textContent = this.isFillMode ? 'Lấp đầy' : 'Vừa khung';
    });

    this.speedBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openSpeedMenu();
    });

    this.sleepBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openSleepMenu();
    });

    this.subBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openSubtitleMenu();
    });

    this.root.querySelector('[data-role="more"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.openMoreMenu();
    });

    this.subFileInput.addEventListener('change', async () => {
      const f = this.subFileInput.files?.[0];
      if (!f) return;
      const text = await f.text();
      const vtt = convertSrtToVtt(text);
      this.attachSubtitleTrack(vtt, f.name);
      if (this.currentRecord && this.currentRecord.storageMode !== 'direct-files') {
        this.callbacks.onProgressSave(this.currentRecord.id, {
          subtitleVtt: vtt,
          subtitleLabel: f.name,
        });
      }
      this.closeQuickMenu();
    });

    this.seekInput.addEventListener('input', () => {
      this.isScrubbing = true;
      this.updateTimeLabels(Number(this.seekInput.value), this.videoEl.duration || 0);
    });
    this.seekInput.addEventListener('change', () => {
      const target = Number(this.seekInput.value);
      if (Number.isFinite(target)) this.videoEl.currentTime = target;
      this.isScrubbing = false;
      this.flushProgress(true);
    });

    this.videoEl.addEventListener('loadedmetadata', () => {
      const dur = Number.isFinite(this.videoEl.duration) ? this.videoEl.duration : 0;
      this.seekInput.max = String(dur || 100);
      if (this.pendingResumeSec > 1 && dur > 0 && this.pendingResumeSec < dur - 2) {
        this.videoEl.currentTime = this.pendingResumeSec;
      }
      this.pendingResumeSec = 0;

      const codecInfo = this.detectCodecInfo();
      this.callbacks.onMetricsUpdate({
        videoDurationSec: dur,
        videoWidth: this.videoEl.videoWidth || null,
        videoHeight: this.videoEl.videoHeight || null,
        codecInfo,
      });

      if (this.currentRecord && this.currentRecord.storageMode !== 'direct-files') {
        this.callbacks.onProgressSave(this.currentRecord.id, {
          durationSec: dur,
          width: this.videoEl.videoWidth || null,
          height: this.videoEl.videoHeight || null,
          codecInfo,
          offlineVerifiedAt: Date.now(),
        });
      }
      this.updateTimeLabels(this.videoEl.currentTime, dur);
    });

    const recordFirstFrame = () => {
      if (this.firstFrameRecorded || this.loadStartMs <= 0) return;
      this.firstFrameRecorded = true;
      const ttff = Math.max(1, Math.round(performance.now() - this.loadStartMs));
      this.callbacks.onMetricsUpdate({
        timeToFirstFrameMs: ttff,
        lastSuccessfulPlaybackAt: Date.now(),
      });
    };

    this.videoEl.addEventListener('loadeddata', recordFirstFrame);
    this.videoEl.addEventListener('playing', () => {
      recordFirstFrame();
      this.playBtn.innerHTML = ICONS.pause;
      this.scheduleControlsHide();
    });
    this.videoEl.addEventListener('pause', () => {
      this.playBtn.innerHTML = ICONS.play;
      this.flushProgress(true);
      this.setControlsVisible(true);
    });
    this.videoEl.addEventListener('timeupdate', () => {
      if (!this.isScrubbing) {
        this.seekInput.value = String(this.videoEl.currentTime || 0);
        this.updateTimeLabels(this.videoEl.currentTime, this.videoEl.duration || 0);
      }
      this.flushProgress(false);
    });
    this.videoEl.addEventListener('ended', () => {
      this.playBtn.innerHTML = ICONS.play;
      const finishedId = this.currentRecord?.id;
      this.flushProgress(true, true);
      if (this.sleepModeMinutes === -1) {
        this.clearSleepTimer();
        this.setControlsVisible(true);
        return;
      }
      if (this.settings.autoplayNext && finishedId && this.callbacks.onRequestNext) {
        this.callbacks.onRequestNext(finishedId);
      } else {
        this.setControlsVisible(true);
      }
    });
    this.videoEl.addEventListener('error', () => {
      const err = this.videoEl.error;
      const msg = err
        ? `MediaError mã ${err.code}${err.message ? `: ${err.message}` : ''}`
        : 'Không thể giải mã hoặc phát video này.';
      this.errorBanner.textContent = `Lỗi phát video: ${msg}`;
      this.errorBanner.classList.remove('hidden');
      this.callbacks.onMetricsUpdate({ playbackError: msg });
    });
  }

  private openSpeedMenu(): void {
    const cur = this.videoEl.playbackRate || 1;
    this.quickMenu.innerHTML = `
      <div class="vp-menu-title">Tốc độ phát</div>
      <div class="vp-menu-grid">
        ${SPEED_OPTIONS.map(
          (r) =>
            `<button type="button" class="vp-menu-chip ${r === cur ? 'active' : ''}" data-rate="${r}">${r}x</button>`
        ).join('')}
      </div>
    `;
    this.quickMenu.classList.remove('hidden');
    this.quickMenu.querySelectorAll<HTMLButtonElement>('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const r = Number(btn.dataset.rate) || 1;
        this.videoEl.playbackRate = r;
        this.speedBtn.textContent = `Tốc độ ${r}x`;
        this.updateTimeLabels(this.videoEl.currentTime, this.videoEl.duration || 0);
        this.flushProgress(true);
        this.closeQuickMenu();
      });
    });
  }

  private openSleepMenu(): void {
    this.quickMenu.innerHTML = `
      <div class="vp-menu-title">Hẹn giờ ngủ</div>
      <div class="vp-menu-list">
        ${SLEEP_OPTIONS.map(
          (opt) =>
            `<button type="button" class="vp-menu-item ${this.sleepModeMinutes === opt.minutes ? 'active' : ''}" data-mins="${opt.minutes}">${opt.label}</button>`
        ).join('')}
      </div>
    `;
    this.quickMenu.classList.remove('hidden');
    this.quickMenu.querySelectorAll<HTMLButtonElement>('[data-mins]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const mins = Number(btn.dataset.mins);
        this.setSleepTimer(mins);
        this.closeQuickMenu();
      });
    });
  }

  private openSubtitleMenu(): void {
    const tracks = Array.from(this.videoEl.textTracks);
    const hasActive = tracks.some((t) => t.mode === 'showing');
    this.quickMenu.innerHTML = `
      <div class="vp-menu-title">Phụ đề (.vtt / .srt)</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item ${!hasActive ? 'active' : ''}" data-sub-act="off">Tắt phụ đề</button>
        ${tracks
          .map(
            (t, idx) =>
              `<button type="button" class="vp-menu-item ${t.mode === 'showing' ? 'active' : ''}" data-sub-idx="${idx}">${t.label || `Phụ đề #${idx + 1}`}</button>`
          )
          .join('')}
        <button type="button" class="vp-menu-item" data-sub-act="load">+ Chọn tệp .vtt / .srt từ Tệp</button>
      </div>
    `;
    this.quickMenu.classList.remove('hidden');
    this.quickMenu.querySelector('[data-sub-act="off"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      for (const t of Array.from(this.videoEl.textTracks)) t.mode = 'disabled';
      this.subBtn.textContent = 'Phụ đề';
      this.closeQuickMenu();
    });
    this.quickMenu.querySelector('[data-sub-act="load"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.subFileInput.value = '';
      this.subFileInput.click();
    });
    this.quickMenu.querySelectorAll<HTMLButtonElement>('[data-sub-idx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const targetIdx = Number(btn.dataset.subIdx);
        Array.from(this.videoEl.textTracks).forEach((t, i) => {
          t.mode = i === targetIdx ? 'showing' : 'disabled';
        });
        this.subBtn.textContent = 'Phụ đề: Bật';
        this.closeQuickMenu();
      });
    });
  }

  private openMoreMenu(): void {
    this.quickMenu.innerHTML = `
      <div class="vp-menu-title">Tùy chọn nâng cao</div>
      <div class="vp-menu-list">
        <button type="button" class="vp-menu-item" data-more="prev">Video trước</button>
        <button type="button" class="vp-menu-item" data-more="next">Video tiếp theo</button>
        <button type="button" class="vp-menu-item" data-more="restart">Phát lại từ đầu</button>
        <button type="button" class="vp-menu-item" data-more="native-fs">Toàn màn hình gốc (iOS)</button>
        <button type="button" class="vp-menu-item" data-more="seek-test">Chạy kiểm tra tua 85% (Probe)</button>
      </div>
    `;
    this.quickMenu.classList.remove('hidden');
    this.quickMenu.querySelectorAll<HTMLButtonElement>('[data-more]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const act = btn.dataset.more;
        this.closeQuickMenu();
        if (act === 'prev' && this.currentRecord) {
          this.callbacks.onRequestPrev?.(this.currentRecord.id);
        } else if (act === 'next' && this.currentRecord) {
          this.callbacks.onRequestNext?.(this.currentRecord.id);
        } else if (act === 'restart') {
          this.videoEl.currentTime = 0;
          void this.videoEl.play().catch(() => {});
        } else if (act === 'native-fs') {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const v = this.videoEl as any;
          if (typeof v.webkitEnterFullscreen === 'function') v.webkitEnterFullscreen();
          else if (typeof this.videoEl.requestFullscreen === 'function') {
            void this.videoEl.requestFullscreen().catch(() => {});
          }
        } else if (act === 'seek-test') {
          const res = await this.runSeekTest();
          alert(res.ok ? `Kiểm tra tua thành công:\n${res.detail}` : `Kiểm tra tua lỗi:\n${res.detail}`);
        }
      });
    });
  }

  private closeQuickMenu(): void {
    this.quickMenu.classList.add('hidden');
  }

  private setSleepTimer(minutes: number): void {
    this.clearSleepTimer();
    this.sleepModeMinutes = minutes;
    if (minutes === 0) {
      this.sleepBtn.textContent = 'Hẹn giờ ngủ';
      return;
    }
    if (minutes === -1) {
      this.sleepBtn.textContent = 'Ngủ: Hết video';
      return;
    }
    this.sleepBtn.textContent = `Ngủ: ${minutes}p`;
    this.sleepTimer = setTimeout(() => {
      this.videoEl.pause();
      this.clearSleepTimer();
    }, minutes * 60_000);
  }

  private clearSleepTimer(): void {
    if (this.sleepTimer) {
      clearTimeout(this.sleepTimer);
      this.sleepTimer = null;
    }
    this.sleepModeMinutes = 0;
    this.sleepBtn.textContent = 'Hẹn giờ ngủ';
  }

  private attachSubtitleTrack(vttText: string, label: string): void {
    this.clearSubtitleTrack();
    const blob = new Blob([vttText], { type: 'text/vtt;charset=utf-8' });
    this.currentSubUrl = URL.createObjectURL(blob);
    const track = document.createElement('track');
    track.kind = 'subtitles';
    track.label = label;
    track.srclang = 'vi';
    track.src = this.currentSubUrl;
    track.default = true;
    this.videoEl.appendChild(track);
    track.track.mode = 'showing';
    this.subBtn.textContent = 'Phụ đề: Bật';
  }

  private clearSubtitleTrack(): void {
    this.videoEl.querySelectorAll('track').forEach((t) => t.remove());
    if (this.currentSubUrl) {
      URL.revokeObjectURL(this.currentSubUrl);
      this.currentSubUrl = null;
    }
    this.subBtn.textContent = 'Phụ đề';
  }

  private detectCodecInfo(): string {
    const type = this.currentRecord?.mimeType || 'video/mp4';
    const h264 = this.videoEl.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"');
    const hevc = this.videoEl.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"');
    const res =
      this.videoEl.videoWidth && this.videoEl.videoHeight
        ? `${this.videoEl.videoWidth}x${this.videoEl.videoHeight}`
        : 'không rõ';
    return `${type} (${res}) | H.264:${h264 || 'no'} HEVC:${hevc || 'no'}`;
  }

  private seekBy(deltaSec: number): void {
    if (!this.videoEl.src || !Number.isFinite(this.videoEl.duration)) return;
    const next = Math.max(0, Math.min(this.videoEl.duration, this.videoEl.currentTime + deltaSec));
    this.videoEl.currentTime = next;
    this.seekInput.value = String(next);
    this.updateTimeLabels(next, this.videoEl.duration);
    this.flushProgress(true);
  }

  private showSeekFeedback(side: 'left' | 'right', accumulatedSec: number): void {
    const pill = side === 'left' ? this.seekPillLeft : this.seekPillRight;
    const other = side === 'left' ? this.seekPillRight : this.seekPillLeft;
    other.classList.add('hidden');
    pill.textContent = `${accumulatedSec > 0 ? '+' : '−'}${Math.abs(accumulatedSec)}s`;
    pill.classList.remove('hidden');
  }

  private updateTimeLabels(current: number, total: number): void {
    this.timeCurrentEl.textContent = `${formatDuration(current)} / ${formatDuration(total)}`;
    const rate = this.videoEl.playbackRate || 1;
    const remRaw = Math.max(0, (Number.isFinite(total) ? total : 0) - current);
    const remAdjusted = remRaw / rate;
    this.timeRemSpeedEl.textContent =
      remRaw > 0
        ? rate !== 1
          ? `Còn ${formatDuration(remAdjusted)} (${rate}x)`
          : `Còn ${formatDuration(remRaw)}`
        : '';
  }

  private setControlsVisible(visible: boolean): void {
    this.controlsVisible = visible;
    this.controlsOverlay.dataset.visible = String(visible);
    if (visible && !this.videoEl.paused) {
      this.scheduleControlsHide();
    } else if (this.hideControlsTimer) {
      clearTimeout(this.hideControlsTimer);
      this.hideControlsTimer = null;
    }
  }

  private scheduleControlsHide(): void {
    if (this.hideControlsTimer) clearTimeout(this.hideControlsTimer);
    this.hideControlsTimer = setTimeout(() => {
      if (!this.videoEl.paused && !this.isScrubbing && this.quickMenu.classList.contains('hidden')) {
        this.controlsVisible = false;
        this.controlsOverlay.dataset.visible = 'false';
      }
    }, 3200);
  }

  private flushProgress(force: boolean, ended = false): void {
    if (!this.currentRecord || this.currentRecord.storageMode === 'direct-files') return;
    const now = Date.now();
    const currentTime = this.videoEl.currentTime || 0;
    if (!force && (now - this.lastSaveWallMs < 3000 || Math.abs(currentTime - this.lastSavedTime) < 1)) {
      return;
    }
    this.lastSaveWallMs = now;
    this.lastSavedTime = currentTime;

    const dur = Number.isFinite(this.videoEl.duration) ? this.videoEl.duration : this.currentRecord.durationSec ?? 0;
    const watched = ended || (dur > 0 && currentTime / dur >= 0.92);

    this.callbacks.onProgressSave(this.currentRecord.id, {
      currentTimeSec: ended ? 0 : currentTime,
      playbackRate: this.videoEl.playbackRate || 1,
      watched,
      lastPlayedAt: now,
    });
  }
}
