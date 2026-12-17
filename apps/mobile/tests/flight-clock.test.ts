import { describe, expect, it } from 'vitest';
import { computeFlightStatus, formatHoursMinutes } from '../src/utils/flight-clock';
import { convertSrtToVtt } from '../src/utils/subtitles';

describe('Flight Clock offline computation', () => {
  it('computes elapsed, remaining, progress, and destination arrival accurately', () => {
    const dep = new Date('2026-12-17T08:00:00Z');
    const now = dep.getTime() + 5 * 3600_000; // 5h into a 20h flight
    const res = computeFlightStatus(
      {
        fromAirport: 'SGN',
        toAirport: 'JFK',
        departureIso: dep.toISOString(),
        durationMinutes: 20 * 60,
        destUtcOffsetHours: -5,
      },
      now
    );

    expect(res.configured).toBe(true);
    expect(res.status).toBe('in_flight');
    expect(res.elapsedMinutes).toBe(300);
    expect(res.remainingMinutes).toBe(900);
    expect(res.progressPercent).toBeCloseTo(25, 1);
    expect(formatHoursMinutes(res.remainingMinutes)).toBe('15:00');
    // 08:00Z + 20h = 04:00Z next day; UTC-5 => 23:00
    expect(res.estimatedArrivalDest).toContain('23:00');
  });

  it('converts SRT timestamps to WebVTT cleanly', () => {
    const srt = '1\n00:01:02,345 --> 00:01:05,678\nXin chào FlightOS\n';
    const vtt = convertSrtToVtt(srt);
    expect(vtt.startsWith('WEBVTT\n\n')).toBe(true);
    expect(vtt).toContain('00:01:02.345 --> 00:01:05.678');
  });
});
