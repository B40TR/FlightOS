/**
 * Deterministic Gesture State Machine for YouTube-inspired touch playback.
 *
 * Guarantees:
 * - Single tap toggles controls (after double-tap window).
 * - Double tap left/right seeks backward/forward and accumulates on repeated taps.
 * - Press-and-hold (>= holdDelayMs) activates temporary 2x playback speed and
 *   always restores the exact prior speed on release, cancel, drag, blur, or visibilitychange.
 * - A single interaction can NEVER trigger conflicting actions (e.g. hold-2x never fires tap/seek).
 */

export type TapSide = 'left' | 'center' | 'right';

export interface GestureCallbacks {
  onSingleTap: () => void;
  onDoubleTapSeek: (side: 'left' | 'right', accumulatedSec: number, deltaSec: number) => void;
  onSeekBurstEnd?: () => void;
  onHoldSpeedStart: (targetRate: number) => void;
  onHoldSpeedEnd: (restoreRate: number) => void;
  getCurrentPlaybackRate: () => number;
}

export interface GestureConfig {
  seekStepSec?: number;
  doubleTapWindowMs?: number;
  seekBurstWindowMs?: number;
  holdDelayMs?: number;
  holdMoveTolerancePx?: number;
  holdSpeedRate?: number;
}

type State = 'IDLE' | 'POINTER_DOWN' | 'HOLD_2X' | 'SEEK_BURST';

export class PlayerGestureController {
  private state: State = 'IDLE';
  private activePointerId: number | null = null;
  private downX = 0;
  private downY = 0;
  private downSide: TapSide = 'center';
  private movedTooFar = false;

  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  private singleTapTimer: ReturnType<typeof setTimeout> | null = null;
  private seekBurstTimer: ReturnType<typeof setTimeout> | null = null;

  private lastTapTime = 0;
  private lastTapSide: TapSide | null = null;
  private seekBurstSide: 'left' | 'right' | null = null;
  private seekAccumulatedSec = 0;
  private savedPlaybackRate = 1;

  private readonly seekStepSec: number;
  private readonly doubleTapWindowMs: number;
  private readonly seekBurstWindowMs: number;
  private readonly holdDelayMs: number;
  private readonly holdMoveTolerancePx: number;
  private readonly holdSpeedRate: number;
  private readonly callbacks: GestureCallbacks;

  constructor(callbacks: GestureCallbacks, config: GestureConfig = {}) {
    this.callbacks = callbacks;
    this.seekStepSec = config.seekStepSec ?? 10;
    this.doubleTapWindowMs = config.doubleTapWindowMs ?? 250;
    this.seekBurstWindowMs = config.seekBurstWindowMs ?? 750;
    this.holdDelayMs = config.holdDelayMs ?? 260;
    this.holdMoveTolerancePx = config.holdMoveTolerancePx ?? 16;
    this.holdSpeedRate = config.holdSpeedRate ?? 2;
  }

  public getState(): State {
    return this.state;
  }

  public classifySide(clientX: number, rectLeft: number, rectWidth: number): TapSide {
    if (rectWidth <= 0) return 'center';
    const ratio = (clientX - rectLeft) / rectWidth;
    if (ratio < 0.36) return 'left';
    if (ratio > 0.64) return 'right';
    return 'center';
  }

  public handlePointerDown(
    pointerId: number,
    clientX: number,
    clientY: number,
    rectLeft: number,
    rectWidth: number,
    now = Date.now()
  ): void {
    // Ignore secondary touches while one pointer is active
    if (this.activePointerId !== null && this.activePointerId !== pointerId) {
      return;
    }

    this.activePointerId = pointerId;
    this.downX = clientX;
    this.downY = clientY;
    this.movedTooFar = false;
    this.downSide = this.classifySide(clientX, rectLeft, rectWidth);

    // If currently in a seek burst on the same side, keep burst alive; don't start hold yet
    if (this.state === 'SEEK_BURST' && this.downSide === this.seekBurstSide) {
      return;
    }

    this.state = 'POINTER_DOWN';
    this.clearHoldTimer();
    this.holdTimer = setTimeout(() => {
      if (this.state === 'POINTER_DOWN' && !this.movedTooFar) {
        this.clearSingleTapTimer();
        this.clearSeekBurst();
        this.savedPlaybackRate = this.callbacks.getCurrentPlaybackRate();
        this.state = 'HOLD_2X';
        this.callbacks.onHoldSpeedStart(this.holdSpeedRate);
      }
    }, this.holdDelayMs);

    // Prevent unused parameter warning if caller supplies deterministic timestamp
    void now;
  }

  public handlePointerMove(pointerId: number, clientX: number, clientY: number): void {
    if (this.activePointerId !== pointerId) return;
    const dist = Math.hypot(clientX - this.downX, clientY - this.downY);
    if (dist > this.holdMoveTolerancePx) {
      this.movedTooFar = true;
      if (this.state === 'POINTER_DOWN') {
        this.clearHoldTimer();
      }
    }
  }

  public handlePointerUp(pointerId: number, now = Date.now()): void {
    if (this.activePointerId !== pointerId) return;
    this.activePointerId = null;
    this.clearHoldTimer();

    if (this.state === 'HOLD_2X') {
      this.endHoldSpeed();
      return;
    }

    if (this.movedTooFar) {
      this.state = 'IDLE';
      return;
    }

    const side = this.downSide;

    // Continuing an active double-tap seek burst on the same side
    if (this.state === 'SEEK_BURST' && this.seekBurstSide && side === this.seekBurstSide) {
      const delta = side === 'left' ? -this.seekStepSec : this.seekStepSec;
      this.seekAccumulatedSec += delta;
      this.callbacks.onDoubleTapSeek(side, this.seekAccumulatedSec, delta);
      this.armSeekBurstTimer();
      this.lastTapTime = now;
      this.lastTapSide = side;
      return;
    }

    // Check if this tap completes a double-tap on left or right
    if (
      (side === 'left' || side === 'right') &&
      this.lastTapSide === side &&
      now - this.lastTapTime <= this.doubleTapWindowMs
    ) {
      this.clearSingleTapTimer();
      this.state = 'SEEK_BURST';
      this.seekBurstSide = side;
      const delta = side === 'left' ? -this.seekStepSec : this.seekStepSec;
      this.seekAccumulatedSec = delta;
      this.callbacks.onDoubleTapSeek(side, this.seekAccumulatedSec, delta);
      this.armSeekBurstTimer();
      this.lastTapTime = now;
      this.lastTapSide = side;
      return;
    }

    // Otherwise schedule a single-tap toggle (waits doubleTapWindowMs only for left/right)
    this.lastTapTime = now;
    this.lastTapSide = side;
    this.state = 'IDLE';

    if (side === 'center') {
      this.clearSingleTapTimer();
      this.callbacks.onSingleTap();
    } else {
      this.clearSingleTapTimer();
      this.singleTapTimer = setTimeout(() => {
        this.singleTapTimer = null;
        if (this.state === 'IDLE') {
          this.callbacks.onSingleTap();
        }
      }, this.doubleTapWindowMs);
    }
  }

  public handleCancel(): void {
    this.activePointerId = null;
    this.clearHoldTimer();
    this.clearSingleTapTimer();
    if (this.state === 'HOLD_2X') {
      this.endHoldSpeed();
    } else {
      this.clearSeekBurst();
      this.state = 'IDLE';
    }
  }

  public dispose(): void {
    this.handleCancel();
  }

  private endHoldSpeed(): void {
    const restore = this.savedPlaybackRate;
    this.state = 'IDLE';
    this.lastTapTime = 0;
    this.lastTapSide = null;
    this.callbacks.onHoldSpeedEnd(restore);
  }

  private armSeekBurstTimer(): void {
    if (this.seekBurstTimer !== null) clearTimeout(this.seekBurstTimer);
    this.seekBurstTimer = setTimeout(() => {
      this.clearSeekBurst();
      this.state = 'IDLE';
    }, this.seekBurstWindowMs);
  }

  private clearSeekBurst(): void {
    if (this.seekBurstTimer !== null) {
      clearTimeout(this.seekBurstTimer);
      this.seekBurstTimer = null;
    }
    if (this.seekBurstSide !== null) {
      this.seekBurstSide = null;
      this.seekAccumulatedSec = 0;
      this.callbacks.onSeekBurstEnd?.();
    }
  }

  private clearHoldTimer(): void {
    if (this.holdTimer !== null) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
  }

  private clearSingleTapTimer(): void {
    if (this.singleTapTimer !== null) {
      clearTimeout(this.singleTapTimer);
      this.singleTapTimer = null;
    }
  }
}
