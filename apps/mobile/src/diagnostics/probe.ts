import { probeIndexedDB } from '../storage/db';
import {
  checkPersistentStorage,
  getStorageEstimate,
  probeOPFS,
  type OpfsProbeResult,
  type StorageEstimateInfo,
} from '../storage/opfs';
import { inspectServiceWorkerAndCache, type SwStatus } from '../sw/sw-client';
import type { DiagnosticItem, PlaybackMetrics } from '../types';
import { formatBytes, formatDuration, formatTimestamp } from '../utils/format';

export interface ProbeSnapshot {
  timestamp: number;
  isStandalone: boolean;
  isSecureContext: boolean;
  isIOS: boolean;
  sw: SwStatus;
  opfs: OpfsProbeResult;
  idb: { ok: boolean; detail: string };
  storage: StorageEstimateInfo;
  persistent: { supported: boolean; persisted: boolean };
  items: DiagnosticItem[];
}

export function detectStandalonePwa(): boolean {
  const mql = window.matchMedia?.('(display-mode: standalone)')?.matches ?? false;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const iosStandalone = Boolean((navigator as any).standalone);
  return mql || iosStandalone;
}

export function detectIOSDevice(): boolean {
  const ua = navigator.userAgent || '';
  return /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export async function runDiagnosticsProbe(metrics: PlaybackMetrics): Promise<ProbeSnapshot> {
  const [sw, opfs, idb, storage, persistent] = await Promise.all([
    inspectServiceWorkerAndCache(),
    probeOPFS(),
    probeIndexedDB(),
    getStorageEstimate(),
    checkPersistentStorage(),
  ]);

  const isStandalone = detectStandalonePwa();
  const isSecureContext = window.isSecureContext;
  const isIOS = detectIOSDevice();

  const items: DiagnosticItem[] = [
    {
      id: 'browser',
      label: 'Browser Information',
      value: `${isIOS ? 'iOS / iPadOS' : 'Non-iOS'} — ${navigator.userAgent}`,
      status: isIOS ? 'PASS' : 'WARNING',
      detail: isIOS
        ? 'Running on an iOS/iPadOS device.'
        : 'Running on desktop/non-iOS. Physical iPhone test still required.',
    },
    {
      id: 'standalone',
      label: 'Standalone PWA Status',
      value: isStandalone ? 'Installed Standalone PWA' : 'Running in Browser Tab',
      status: isStandalone ? 'PASS' : 'WARNING',
      detail: isStandalone
        ? 'Launched from Home Screen.'
        : 'Add to Home Screen in Safari and launch from the icon to test standalone persistence.',
    },
    {
      id: 'secure',
      label: 'Secure Context (HTTPS)',
      value: isSecureContext ? 'Yes (Secure Context)' : 'No (Insecure)',
      status: isSecureContext ? 'PASS' : 'FAIL',
      detail: window.location.origin,
    },
    {
      id: 'sw-reg',
      label: 'Service Worker Registration',
      value: sw.registered ? `Registered (${sw.scope ?? './'})` : sw.error ?? 'Not Registered',
      status: sw.registered ? 'PASS' : 'FAIL',
    },
    {
      id: 'sw-ctrl',
      label: 'Service Worker Control',
      value: sw.controlled ? 'Controlling Page' : 'Not Controlling Yet (Reload once after install)',
      status: sw.controlled ? 'PASS' : 'WARNING',
    },
    {
      id: 'cache',
      label: 'Offline App Shell Cache',
      value: sw.cacheReady
        ? `Ready (${sw.cachedCount}/${sw.expectedCount || sw.cachedCount} assets cached)`
        : `Incomplete (${sw.cachedCount}/${sw.expectedCount})`,
      status: sw.cacheReady ? 'PASS' : sw.cachedCount > 0 ? 'WARNING' : 'FAIL',
      detail:
        sw.missingAssets.length > 0
          ? `Missing: ${sw.missingAssets.join(', ')}`
          : sw.cacheName ?? 'No cache yet',
    },
    {
      id: 'opfs',
      label: 'OPFS Availability',
      value: opfs.available ? `Available (${opfs.preferredMode})` : 'Unavailable',
      status: opfs.available ? 'PASS' : 'FAIL',
      detail: opfs.detail,
    },
    {
      id: 'idb',
      label: 'IndexedDB Availability',
      value: idb.ok ? 'Available & Verified' : 'Failed',
      status: idb.ok ? 'PASS' : 'FAIL',
      detail: idb.detail,
    },
    {
      id: 'quota',
      label: 'Estimated Storage Quota',
      value: storage.supported ? formatBytes(storage.quotaBytes) : 'Unsupported',
      status: storage.supported && (storage.quotaBytes ?? 0) > 0 ? 'PASS' : 'WARNING',
      detail: 'Estimate only — not a hard OS guarantee.',
    },
    {
      id: 'usage',
      label: 'Estimated Storage Usage',
      value: storage.supported ? formatBytes(storage.usageBytes) : 'Unsupported',
      status: storage.supported ? 'PASS' : 'WARNING',
    },
    {
      id: 'remaining',
      label: 'Estimated Remaining Storage',
      value: storage.supported ? formatBytes(storage.remainingBytes) : 'Unsupported',
      status:
        !storage.supported
          ? 'WARNING'
          : (storage.remainingBytes ?? 0) < 512 * 1024 * 1024
            ? 'WARNING'
            : 'PASS',
    },
    {
      id: 'persist',
      label: 'Persistent Storage Status',
      value: !persistent.supported
        ? 'API Unsupported'
        : persistent.persisted
          ? 'Granted (Persisted)'
          : 'Not Granted Yet',
      status: persistent.persisted ? 'PASS' : 'WARNING',
      detail: 'iOS Safari does not guarantee storage can never be evicted under extreme disk pressure.',
    },
    {
      id: 'sel-size',
      label: 'Selected Video Size',
      value: metrics.selectedVideoSizeBytes !== null ? formatBytes(metrics.selectedVideoSizeBytes) : 'None selected',
      status: metrics.selectedVideoSizeBytes !== null ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'imp-size',
      label: 'Imported Video Size',
      value: metrics.importedVideoSizeBytes !== null ? formatBytes(metrics.importedVideoSizeBytes) : 'Not imported',
      status: metrics.importedVideoSizeBytes !== null ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'imp-dur',
      label: 'Import Duration',
      value: metrics.importDurationMs !== null ? `${(metrics.importDurationMs / 1000).toFixed(2)} s` : 'Not measured',
      status: metrics.importDurationMs !== null ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'imp-tput',
      label: 'Import Throughput',
      value: metrics.importThroughputMBps !== null ? `${metrics.importThroughputMBps.toFixed(1)} MB/s` : 'Not measured',
      status: metrics.importThroughputMBps !== null ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'vid-dur',
      label: 'Video Duration',
      value: metrics.videoDurationSec !== null ? formatDuration(metrics.videoDurationSec) : 'Not loaded',
      status: metrics.videoDurationSec !== null ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'vid-res',
      label: 'Video Resolution',
      value:
        metrics.videoWidth && metrics.videoHeight
          ? `${metrics.videoWidth} × ${metrics.videoHeight}`
          : 'Not loaded',
      status: metrics.videoWidth && metrics.videoHeight ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'vid-codec',
      label: 'Video Codec Information',
      value: metrics.codecInfo ?? 'Not loaded',
      status: metrics.codecInfo ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'ttff',
      label: 'Time to First Frame',
      value: metrics.timeToFirstFrameMs !== null ? `${metrics.timeToFirstFrameMs} ms` : 'Not measured',
      status: metrics.timeToFirstFrameMs !== null ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'play-err',
      label: 'Playback Errors',
      value: metrics.playbackError ?? 'None',
      status: metrics.playbackError ? 'FAIL' : 'PASS',
    },
    {
      id: 'seek-test',
      label: 'Seeking Test Results',
      value: metrics.seekTestResult ?? 'Run Seek Test in player',
      status: metrics.seekTestStatus,
    },
    {
      id: 'last-play',
      label: 'Last Successful Playback',
      value: formatTimestamp(metrics.lastSuccessfulPlaybackAt),
      status: metrics.lastSuccessfulPlaybackAt ? 'PASS' : 'UNTESTED',
    },
    {
      id: 'phys-airplane',
      label: 'Airplane Mode Cold Startup',
      value: 'Close app, enable Airplane Mode + Wi-Fi Off, reopen from Home Screen',
      status: 'REQUIRES PHYSICAL DEVICE TEST',
    },
    {
      id: 'phys-restart',
      label: 'iPhone Restart Persistence',
      value: 'Reboot iPhone, reopen FlightOS offline, verify imported video plays',
      status: 'REQUIRES PHYSICAL DEVICE TEST',
    },
  ];

  return {
    timestamp: Date.now(),
    isStandalone,
    isSecureContext,
    isIOS,
    sw,
    opfs,
    idb,
    storage,
    persistent,
    items,
  };
}
