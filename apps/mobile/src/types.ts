export type DiagnosticStatus =
  | 'PASS'
  | 'FAIL'
  | 'WARNING'
  | 'UNTESTED'
  | 'REQUIRES PHYSICAL DEVICE TEST';

export type ImportState =
  | 'Pending'
  | 'Importing'
  | 'Verifying'
  | 'Ready'
  | 'Failed'
  | 'Cancelled';

export type StorageStrategy = 'opfs-sync-worker' | 'opfs-writable' | 'direct-files';

export interface VideoRecord {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  importedSizeBytes: number;
  storageMode: StorageStrategy;
  opfsPath: string | null;
  importState: ImportState;
  importDurationMs: number | null;
  importThroughputMbps: number | null;
  durationSec: number | null;
  width: number | null;
  height: number | null;
  codecInfo: string | null;
  currentTimeSec: number;
  playbackRate: number;
  watched: boolean;
  addedAt: number;
  lastPlayedAt: number | null;
  // Non-breaking optional fields added in v0.2
  favorite?: boolean;
  playlist?: string;
  channel?: string;
  category?: string;
  thumbnailDataUrl?: string;
  subtitleVtt?: string;
  subtitleLabel?: string;
  offlineVerifiedAt?: number;
}

export interface AppSettings {
  seekStepSec: number;
  holdSpeedRate: number;
  autoplayNext: boolean;
  rememberPlaybackRate: boolean;
  defaultPlaybackRate: number;
  pureBlackBg: boolean;
  lockUpdatesDuringFlight: boolean;
  airplaneModeConfirmedAt: number | null;
  physicalDeviceConfirmedAt: number | null;
}

export const DEFAULT_SETTINGS: AppSettings = {
  seekStepSec: 10,
  holdSpeedRate: 2,
  autoplayNext: true,
  rememberPlaybackRate: true,
  defaultPlaybackRate: 1,
  pureBlackBg: false,
  lockUpdatesDuringFlight: true,
  airplaneModeConfirmedAt: null,
  physicalDeviceConfirmedAt: null,
};

export interface FlightConfig {
  fromAirport: string;
  toAirport: string;
  departureIso: string; // YYYY-MM-DDTHH:mm local input
  durationMinutes: number;
  destUtcOffsetHours: number;
}

export interface DiagnosticItem {
  id: string;
  label: string;
  value: string;
  status: DiagnosticStatus;
  detail?: string;
}

export interface PlaybackMetrics {
  selectedVideoSizeBytes: number | null;
  importedVideoSizeBytes: number | null;
  importDurationMs: number | null;
  importThroughputMBps: number | null;
  videoDurationSec: number | null;
  videoWidth: number | null;
  videoHeight: number | null;
  codecInfo: string | null;
  timeToFirstFrameMs: number | null;
  playbackError: string | null;
  seekTestResult: string | null;
  seekTestStatus: DiagnosticStatus;
  lastSuccessfulPlaybackAt: number | null;
}
