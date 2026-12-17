import { PlayerGestureController } from './gestures';
import { formatDuration } from '../utils/format';
import type { PlaybackMetrics, VideoRecord } from '../types';

const SPEED_OPTIONS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];

export interface VideoPlayerCallbacks {
  onProgressSave: (
    videoId: string,
    patch: Partial<
      Pick<
        VideoRecord,
        'currentTimeSec' | 'playbackRate' | 'watched' | 'lastPlayedAt' | 'durationSec' | 'width' | 'height' | 'codecInfo'
      >
    >
  ) => void;
  onMetricsUpdate: (metrics: Partial<PlaybackMetrics>) => void;
}

export class FlightVideoPlayer {
  private readonly root: HTMLElement;
  private readonly callbacks: VideoPlayerCallbacks;
  private readonly videoEl: HTMLVideoElement;
  private readonly gestureLayer: HTMLElement;
  private readonly controlsOverlay: HTMLElement;
  private readonly seekInput: HTMLInputElement;
  private readonly timeCurrentEl: HTMLElement;
  private readonly timeTotalEl: HTMLElement;
  private readonly timeRemEl: HTMLElement;
  private readonly playBtn: HTMLButtonElement;
  private readonly speedSelect: HTMLSelectElement;
  private readonly fitBtn: HTMLButtonElement;
  private readonly expandBtn: HTMLButtonElement;
  private readonly nativeFsBtn: HTMLButtonElement;
  private readonly lockBtn: HTMLButtonElement;
  private readonly titleEl: HTMLElement;
  private readonly holdPill: HTMLElement;
  private readonly seekPillLeft: HTMLElement;
  private readonly seekPillRight: HTMLElement;
  private readonly errorBanner: HTMLElement;

  private readonly gestures: PlayerGestureController;
  private currentRecord: VideoRecord | null = null;
  private currentObjectUrl: string | null = null;
  private controlsVisible = true;
  private controlsLocked = false;
  private isExpanded = false;
  private isFillMode = false;
  private isScrubbing = false;
  private hideControlsTimer: ReturnType<typeof setTimeout> | null = null;
  private lastSavedTime = -1;
  private lastSaveWallMs = 0;
  private loadStartMs = 0;
  private firstFrameRecorded = false;
  private pendingResumeSec = 0;

  constructor(container: HTMLElement, callbacks: VideoPlayerCallbacks) {
    this.root = container;
    this.callbacks = callbacks;

    this.root.innerHTML = `
      <div class="player-shell" data-expanded="false">
        <div class="player-stage">
          <video class="player-video" playsinline webkit-playsinline preload="metadata"></video>

          <div class="gesture-layer" aria-label="Video touch gesture surface"></div>

          <div class="hold-speed-pill hidden" aria-live="polite">2× Speed &raquo;</div>
          <div class="seek-pill seek-pill-left hidden" aria-live="polite">-10s</div>
          <div class="seek-pill seek-pill-right hidden" aria-live="polite">+10s</div>

          <div class="player-error-banner hidden"></div>

          <div class="controls-overlay" data-visible="true">
            <div class="controls-top">
              <div class="player-title">No video loaded</div>
              <div class="controls-top-actions">
                <button type="button" class="icon-btn" data-role="lock" title="Lock controls">Unlock</button>
                <button type="button" class="icon-btn" data-role="fit" title="Fit / Fill">Fit</button>
                <button type="button" class="icon-btn" data-role="expand" title="Viewport Fullscreen">Expand</button>
                <button type="button" class="icon-btn" data-role="native-fs" title="Native Fullscreen">iOS FS</button>
              </div>
            </div>

            <div class="controls-center">
              <button type="button" class="play-btn" data-role="play" aria-label="Play or Pause">Play</button>
            </div>

            <div class="controls-bottom">
              <div class="seek-row">
                <span class="time-label" data-role="time-current">0:00</span>
                <input type="range" class="seek-bar" data-role="seek" min="0" max="100" step="0.1" value="0" />
                <span class="time-label" data-role="time-total">0:00</span>
                <span class="time-rem" data-role="time-rem">(-0:00)</span>
              </div>
              <div class="bottom-bar-actions">
                <label class="speed-wrap">
                  <span>Speed</span>
                  <select class="speed-select" data-role="speed"></select>
                </label>
                <button type="button" class="chip-btn" data-role="seek-back">-10s</button>
                <button type="button" class="chip-btn" data-role="seek-fwd">+10s</button>
                <button type="button" class="chip-btn" data-role="seek-test">Run Seek Test</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.videoEl = this.root.querySelector('.player-video') as HTMLVideoElement;
    this.gestureLayer = this.root.querySelector('.gesture-layer') as HTMLElement;
    this.controlsOverlay = this.root.querySelector('.controls-overlay') as HTMLElement;
    this.seekInput = this.root.querySelector('[data-role="seek"]') as HTMLInputElement;
    this.timeCurrentEl = this.root.querySelector('[data-role="time-current"]') as HTMLElement;
    this.timeTotalEl = this.root.querySelector('[data-role="time-total"]') as HTMLElement;
    this.timeRemEl = this.root.querySelector('[data-role="time-rem"]') as HTMLElement;
    this.playBtn = this.root.querySelector('[data-role="play"]') as HTMLButtonElement;
    this.speedSelect = this.root.querySelector('[data-role="speed"]') as HTMLSelectElement;
    this.fitBtn = this.root.querySelector('[data-role="fit"]') as HTMLButtonElement;
    this.expandBtn = this.root.querySelector('[data-role="expand"]') as HTMLButtonElement;
    this.nativeFsBtn = this.root.querySelector('[data-role="native-fs"]') as HTMLButtonElement;
    this.lockBtn = this.root.querySelector('[data-role="lock"]') as HTMLButtonElement;
    this.titleEl = this.root.querySelector('.player-title') as HTMLElement;
    this.holdPill = this.root.querySelector('.hold-speed-pill') as HTMLElement;
    this.seekPillLeft = this.root.querySelector('.seek-pill-left') as HTMLElement;
    this.seekPillRight = this.root.querySelector('.seek-pill-right') as HTMLElement;
    this.errorBanner = this.root.querySelector('.player-error-banner') as HTMLElement;

    for (const rate of SPEED_OPTIONS) {
      const opt = document.createElement('option');
      opt.value = String(rate);
      opt.textContent = `${rate}x`;
      if (rate === 1) opt.selected = true;
      this.speedSelect.appendChild(opt);
    }

    // Preserve audio pitch where supported
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const v = this.videoEl as any;
    if ('preservesPitch' in v) v.preservesPitch = true;
    if ('webkitPreservesPitch' in v) v.webkitPreservesPitch = true;

    this.gestures = new PlayerGestureController({
      onSingleTap: () => {
        if (this.controlsLocked) {
          this.showControlsTemporarily(true);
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
        this.holdPill.classList.remove('hidden');
      },
      onHoldSpeedEnd: (restoreRate) => {
        this.videoEl.playbackRate = restoreRate;
        this.speedSelect.value = String(restoreRate);
        this.holdPill.classList.add('hidden');
      },
      getCurrentPlaybackRate: () => this.videoEl.playbackRate || 1,
    });

    this.bindEvents();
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

    const url = URL.createObjectURL(file);
    this.currentObjectUrl = url;
    this.videoEl.src = url;
    this.videoEl.playbackRate = record.playbackRate || 1;
    this.speedSelect.value = String(record.playbackRate || 1);
    this.videoEl.load();

    this.callbacks.onMetricsUpdate({
      playbackError: null,
      timeToFirstFrameMs: null,
    });

    void this.videoEl.play().catch(() => {
      // Autoplay may be blocked until user taps Play; show controls clearly
      this.setControlsVisible(true);
    });
  }

  public releaseCurrentMedia(): void {
    this.flushProgress(true);
    this.gestures.handleCancel();
    this.videoEl.pause();
    this.videoEl.removeAttribute('src');
    this.videoEl.load();
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.currentRecord = null;
  }

  public async runSeekTest(): Promise<{ ok: boolean; detail: string }> {
    if (!this.videoEl.src || !Number.isFinite(this.videoEl.duration) || this.videoEl.duration < 2) {
      return { ok: false, detail: 'Load a video (>= 2s) first before running seek test.' };
    }
    const dur = this.videoEl.duration;
    const targetNearEnd = Math.max(0, Math.min(dur - 1.5, dur * 0.85));
    const originalTime = this.videoEl.currentTime;

    const measureSeek = (target: number): Promise<number> =>
      new Promise((resolve, reject) => {
        const start = performance.now();
        const timeout = window.setTimeout(() => {
          cleanup();
          reject(new Error(`Seek to ${formatDuration(target)} timed out (>8s)`));
        }, 8000);
        const onSeeked = () => {
          cleanup();
          resolve(Math.round(performance.now() - start));
        };
        const onError = () => {
          cleanup();
          reject(new Error('Video error during seek test'));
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
      const detail = `85% seek: ${nearEndMs} ms | return seek: ${backMs} ms`;
      this.callbacks.onMetricsUpdate({
        seekTestResult: detail,
        seekTestStatus: 'PASS',
      });
      return { ok: true, detail };
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      this.callbacks.onMetricsUpdate({
        seekTestResult: detail,
        seekTestStatus: 'FAIL',
      });
      return { ok: false, detail };
    }
  }

  private bindEvents(): void {
    // Gesture surface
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
    this.gestureLayer.addEventListener('pointercancel', () => {
      this.gestures.handleCancel();
    });
    this.gestureLayer.addEventListener('touchcancel', () => {
      this.gestures.handleCancel();
    });

    // Global safety nets for hold-2x & progress persistence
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

    // Controls
    this.playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this.controlsLocked || !this.videoEl.src) return;
      if (this.videoEl.paused) {
        void this.videoEl.play().catch(() => {});
      } else {
        this.videoEl.pause();
      }
    });

    this.root.querySelector('[data-role="seek-back"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.controlsLocked) this.seekBy(-10);
    });
    this.root.querySelector('[data-role="seek-fwd"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!this.controlsLocked) this.seekBy(10);
    });
    this.root.querySelector('[data-role="seek-test"]')?.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.runSeekTest();
    });

    this.speedSelect.addEventListener('change', () => {
      const rate = Number(this.speedSelect.value) || 1;
      this.videoEl.playbackRate = rate;
      this.flushProgress(true);
    });

    this.fitBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isFillMode = !this.isFillMode;
      this.videoEl.style.objectFit = this.isFillMode ? 'cover' : 'contain';
      this.fitBtn.textContent = this.isFillMode ? 'Fill' : 'Fit';
    });

    this.expandBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isExpanded = !this.isExpanded;
      const shell = this.root.querySelector('.player-shell') as HTMLElement;
      shell.dataset.expanded = String(this.isExpanded);
      this.expandBtn.textContent = this.isExpanded ? 'Exit' : 'Expand';
      document.body.classList.toggle('player-expanded-lock', this.isExpanded);
    });

    this.nativeFsBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const v = this.videoEl as any;
      if (typeof v.webkitEnterFullscreen === 'function') {
        v.webkitEnterFullscreen();
      } else if (typeof this.videoEl.requestFullscreen === 'function') {
        void this.videoEl.requestFullscreen().catch(() => {});
      }
    });

    this.lockBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.controlsLocked = !this.controlsLocked;
      this.lockBtn.textContent = this.controlsLocked ? 'Locked' : 'Unlock';
      this.controlsOverlay.classList.toggle('controls-locked', this.controlsLocked);
    });

    this.seekInput.addEventListener('input', () => {
      this.isScrubbing = true;
      const target = Number(this.seekInput.value);
      this.updateTimeLabels(target, this.videoEl.duration || 0);
    });
    this.seekInput.addEventListener('change', () => {
      const target = Number(this.seekInput.value);
      if (Number.isFinite(target)) {
        this.videoEl.currentTime = target;
      }
      this.isScrubbing = false;
      this.flushProgress(true);
    });

    // Video lifecycle events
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

      if (this.currentRecord) {
        this.callbacks.onProgressSave(this.currentRecord.id, {
          durationSec: dur,
          width: this.videoEl.videoWidth || null,
          height: this.videoEl.videoHeight || null,
          codecInfo,
        });
      }
      this.updateTimeLabels(this.videoEl.currentTime, dur);
    });

    const recordFirstFrame = () => {
      if (this.firstFrameRecorded || this.loadStartMs <= 0) return;
      this.firstFrameRecorded = true;
      const ttff = Math.max(1, Math.round(performance.now() - this.loadStartMs));
      const now = Date.now();
      this.callbacks.onMetricsUpdate({
        timeToFirstFrameMs: ttff,
        lastSuccessfulPlaybackAt: now,
      });
    };

    this.videoEl.addEventListener('loadeddata', recordFirstFrame);
    this.videoEl.addEventListener('playing', () => {
      recordFirstFrame();
      this.playBtn.textContent = 'Pause';
      this.scheduleControlsHide();
    });
    this.videoEl.addEventListener('pause', () => {
      this.playBtn.textContent = 'Play';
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
      this.playBtn.textContent = 'Replay';
      this.flushProgress(true, true);
      this.setControlsVisible(true);
    });
    this.videoEl.addEventListener('error', () => {
      const err = this.videoEl.error;
      const msg = err
        ? `MediaError code ${err.code}${err.message ? `: ${err.message}` : ''}`
        : 'Unknown video decode/playback error.';
      this.errorBanner.textContent = `Playback Error: ${msg}`;
      this.errorBanner.classList.remove('hidden');
      this.callbacks.onMetricsUpdate({ playbackError: msg });
    });
  }

  private detectCodecInfo(): string {
    const type = this.currentRecord?.mimeType || 'video/mp4';
    const h264 = this.videoEl.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"');
    const hevc = this.videoEl.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"');
    const res =
      this.videoEl.videoWidth && this.videoEl.videoHeight
        ? `${this.videoEl.videoWidth}x${this.videoEl.videoHeight}`
        : 'unknown res';
    return `${type} (${res}) | browser H.264:${h264 || 'no'} HEVC:${hevc || 'no'}`;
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
    pill.textContent = `${accumulatedSec > 0 ? '+' : ''}${accumulatedSec}s`;
    pill.classList.remove('hidden');
  }

  private updateTimeLabels(current: number, total: number): void {
    this.timeCurrentEl.textContent = formatDuration(current);
    this.timeTotalEl.textContent = formatDuration(total);
    const rem = Math.max(0, (Number.isFinite(total) ? total : 0) - current);
    this.timeRemEl.textContent = `(-${formatDuration(rem)})`;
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

  private showControlsTemporarily(force = false): void {
    if (force) this.setControlsVisible(true);
    this.scheduleControlsHide();
  }

  private scheduleControlsHide(): void {
    if (this.hideControlsTimer) clearTimeout(this.hideControlsTimer);
    this.hideControlsTimer = setTimeout(() => {
      if (!this.videoEl.paused && !this.isScrubbing) {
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
