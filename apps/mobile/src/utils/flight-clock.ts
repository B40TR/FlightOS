import type { FlightConfig } from '../types';

export interface FlightComputation {
  configured: boolean;
  status: 'not_started' | 'in_flight' | 'arrived' | 'unconfigured';
  elapsedMinutes: number;
  remainingMinutes: number;
  progressPercent: number;
  estimatedArrivalLocal: string;
  estimatedArrivalDest: string;
}

export function defaultFlightConfig(): FlightConfig {
  const now = new Date();
  now.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  const iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  return {
    fromAirport: 'SGN',
    toAirport: 'JFK',
    departureIso: iso,
    durationMinutes: 22 * 60,
    destUtcOffsetHours: -5,
  };
}

export function computeFlightStatus(cfg: FlightConfig, nowMs = Date.now()): FlightComputation {
  const depMs = Date.parse(cfg.departureIso);
  if (!Number.isFinite(depMs) || cfg.durationMinutes <= 0) {
    return {
      configured: false,
      status: 'unconfigured',
      elapsedMinutes: 0,
      remainingMinutes: 0,
      progressPercent: 0,
      estimatedArrivalLocal: '--:--',
      estimatedArrivalDest: '--:--',
    };
  }

  const totalMs = cfg.durationMinutes * 60_000;
  const arrMs = depMs + totalMs;

  let status: FlightComputation['status'];
  let elapsedMs = 0;
  let remainingMs = totalMs;

  if (nowMs < depMs) {
    status = 'not_started';
    elapsedMs = 0;
    remainingMs = totalMs;
  } else if (nowMs >= arrMs) {
    status = 'arrived';
    elapsedMs = totalMs;
    remainingMs = 0;
  } else {
    status = 'in_flight';
    elapsedMs = nowMs - depMs;
    remainingMs = arrMs - nowMs;
  }

  const progressPercent = Math.max(0, Math.min(100, (elapsedMs / totalMs) * 100));

  const arrLocalDate = new Date(arrMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  const estimatedArrivalLocal = `${pad(arrLocalDate.getHours())}:${pad(arrLocalDate.getMinutes())}`;

  // Compute destination wall clock using UTC + destUtcOffsetHours
  const destMs = arrMs + cfg.destUtcOffsetHours * 3600_000;
  const destDate = new Date(destMs);
  const estimatedArrivalDest = `${pad(destDate.getUTCHours())}:${pad(destDate.getUTCMinutes())} (UTC${cfg.destUtcOffsetHours >= 0 ? '+' : ''}${cfg.destUtcOffsetHours})`;

  return {
    configured: true,
    status,
    elapsedMinutes: Math.floor(elapsedMs / 60_000),
    remainingMinutes: Math.ceil(remainingMs / 60_000),
    progressPercent,
    estimatedArrivalLocal,
    estimatedArrivalDest,
  };
}

export function formatHoursMinutes(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

export function formatVietnameseDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  if (h > 0) return `${h} giờ ${m} phút`;
  if (m > 0) return `${m} phút`;
  return `${secs} giây`;
}
