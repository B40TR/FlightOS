import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { PlayerGestureController } from '../src/player/gestures';

describe('PlayerGestureController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('triggers single tap on center immediately without double-tap delay', () => {
    const onSingleTap = vi.fn();
    const ctrl = new PlayerGestureController({
      onSingleTap,
      onDoubleTapSeek: vi.fn(),
      onHoldSpeedStart: vi.fn(),
      onHoldSpeedEnd: vi.fn(),
      getCurrentPlaybackRate: () => 1,
    });

    ctrl.handlePointerDown(1, 500, 200, 0, 1000, 100);
    ctrl.handlePointerUp(1, 150);

    expect(onSingleTap).toHaveBeenCalledTimes(1);
  });

  it('accumulates double-tap seeks on left and right without firing single tap', () => {
    const onSingleTap = vi.fn();
    const onDoubleTapSeek = vi.fn();
    const ctrl = new PlayerGestureController({
      onSingleTap,
      onDoubleTapSeek,
      onHoldSpeedStart: vi.fn(),
      onHoldSpeedEnd: vi.fn(),
      getCurrentPlaybackRate: () => 1,
    });

    // Right side taps (x=850 of 1000)
    ctrl.handlePointerDown(1, 850, 200, 0, 1000, 1000);
    ctrl.handlePointerUp(1, 1040);

    ctrl.handlePointerDown(1, 850, 200, 0, 1000, 1150);
    ctrl.handlePointerUp(1, 1180);

    ctrl.handlePointerDown(1, 850, 200, 0, 1000, 1300);
    ctrl.handlePointerUp(1, 1330);

    vi.advanceTimersByTime(1000);

    expect(onSingleTap).not.toHaveBeenCalled();
    expect(onDoubleTapSeek).toHaveBeenCalledTimes(2);
    expect(onDoubleTapSeek).toHaveBeenNthCalledWith(1, 'right', 10, 10);
    expect(onDoubleTapSeek).toHaveBeenNthCalledWith(2, 'right', 20, 10);
  });

  it('activates hold-to-2x and restores exact prior playback speed without firing tap or seek', () => {
    let rate = 1.25;
    const onSingleTap = vi.fn();
    const onDoubleTapSeek = vi.fn();
    const onHoldSpeedStart = vi.fn((r: number) => {
      rate = r;
    });
    const onHoldSpeedEnd = vi.fn((r: number) => {
      rate = r;
    });

    const ctrl = new PlayerGestureController({
      onSingleTap,
      onDoubleTapSeek,
      onHoldSpeedStart,
      onHoldSpeedEnd,
      getCurrentPlaybackRate: () => rate,
    });

    ctrl.handlePointerDown(1, 200, 200, 0, 1000, 100);
    vi.advanceTimersByTime(300);

    expect(onHoldSpeedStart).toHaveBeenCalledWith(2);
    expect(rate).toBe(2);
    expect(ctrl.getState()).toBe('HOLD_2X');

    ctrl.handlePointerUp(1, 500);
    vi.advanceTimersByTime(500);

    expect(onHoldSpeedEnd).toHaveBeenCalledWith(1.25);
    expect(rate).toBe(1.25);
    expect(onSingleTap).not.toHaveBeenCalled();
    expect(onDoubleTapSeek).not.toHaveBeenCalled();
  });

  it('restores prior playback speed on pointer cancel / visibility interruption', () => {
    let rate = 1.5;
    const onHoldSpeedEnd = vi.fn((r: number) => {
      rate = r;
    });

    const ctrl = new PlayerGestureController({
      onSingleTap: vi.fn(),
      onDoubleTapSeek: vi.fn(),
      onHoldSpeedStart: (r) => {
        rate = r;
      },
      onHoldSpeedEnd,
      getCurrentPlaybackRate: () => rate,
    });

    ctrl.handlePointerDown(1, 500, 200, 0, 1000, 100);
    vi.advanceTimersByTime(300);
    expect(rate).toBe(2);

    ctrl.handleCancel();
    expect(onHoldSpeedEnd).toHaveBeenCalledWith(1.5);
    expect(rate).toBe(1.5);
    expect(ctrl.getState()).toBe('IDLE');
  });

  it('cancels hold-to-2x if finger moves beyond tolerance', () => {
    const onHoldSpeedStart = vi.fn();
    const onSingleTap = vi.fn();
    const ctrl = new PlayerGestureController({
      onSingleTap,
      onDoubleTapSeek: vi.fn(),
      onHoldSpeedStart,
      onHoldSpeedEnd: vi.fn(),
      getCurrentPlaybackRate: () => 1,
    });

    ctrl.handlePointerDown(1, 500, 200, 0, 1000, 100);
    ctrl.handlePointerMove(1, 540, 200); // 40px > 16px tolerance
    vi.advanceTimersByTime(400);
    ctrl.handlePointerUp(1, 500);

    expect(onHoldSpeedStart).not.toHaveBeenCalled();
    expect(onSingleTap).not.toHaveBeenCalled();
  });
});
