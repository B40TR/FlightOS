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
