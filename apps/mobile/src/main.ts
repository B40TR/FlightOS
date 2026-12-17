import './styles.css';
import { runDiagnosticsProbe, type ProbeSnapshot } from './diagnostics/probe';
import { FlightVideoPlayer } from './player/video-player';
import {
  deleteVideoRecord,
  listVideoRecords,
  saveVideoRecord,
  updatePlaybackProgress,
} from './storage/db';
import {
  cleanupOrphanOPFSFiles,
  deleteOPFSFile,
  getOPFSFile,
  getStorageEstimate,
  importFileToOPFS,
  requestPersistentStorage,
} from './storage/opfs';
import { applyWaitingUpdate, registerServiceWorker } from './sw/sw-client';
import type { DiagnosticStatus, PlaybackMetrics, VideoRecord } from './types';
import { escapeHtml, formatBytes, formatDuration } from './utils/format';

const metrics: PlaybackMetrics = {
  selectedVideoSizeBytes: null,
  importedVideoSizeBytes: null,
  importDurationMs: null,
  importThroughputMBps: null,
  videoDurationSec: null,
  videoWidth: null,
  videoHeight: null,
  codecInfo: null,
  timeToFirstFrameMs: null,
  playbackError: null,
  seekTestResult: null,
  seekTestStatus: 'UNTESTED',
  lastSuccessfulPlaybackAt: null,
};

let lastProbe: ProbeSnapshot | null = null;
let currentImportAbort: AbortController | null = null;
let player: FlightVideoPlayer;

function badgeClass(status: DiagnosticStatus): string {
  if (status === 'REQUIRES PHYSICAL DEVICE TEST') return 'badge-PHYSICAL';
  return `badge-${status}`;
}

function renderShell(): void {
  const app = document.getElementById('app')!;
  app.innerHTML = `
    <div class="app-shell">
      <header class="app-header">
        <div class="brand">
          <div class="brand-dot"></div>
          <div>
            <h1>FlightOS — Phase 0 Technical Probe</h1>
            <div class="brand-sub">iPhone Offline PWA Storage &amp; Playback Verification</div>
          </div>
        </div>
        <div class="header-pills">
          <span class="pill" id="pill-mode">Checking mode…</span>
          <span class="pill" id="pill-offline">Checking cache…</span>
        </div>
      </header>

      <section id="player-mount"></section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">Video Import &amp; Persistence Test</h2>
          <span class="muted" id="storage-summary">Estimating storage…</span>
        </div>
        <div class="muted">
          <strong>Import to Persistent Storage (OPFS)</strong> copies the video incrementally in 4 MB chunks (never loads full file into RAM) so it survives closing the app and Airplane Mode.
          <strong>Direct Files Playback</strong> plays immediately without copying (session-only fallback).
        </div>
        <div class="btn-row">
          <button type="button" class="btn btn-primary" id="btn-import-opfs">Import Video to Persistent Storage</button>
          <button type="button" class="btn" id="btn-play-direct">Play Directly from Files (No Copy)</button>
        </div>
        <input type="file" id="file-input-opfs" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />
        <input type="file" id="file-input-direct" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />

        <div id="import-box" class="import-progress-box hidden">
          <div class="card-header">
            <span id="import-status-text">Preparing import…</span>
            <button type="button" class="btn btn-danger" id="btn-cancel-import" style="padding: 5px 10px; font-size: 0.78rem;">Cancel</button>
          </div>
          <div class="progress-track"><div class="progress-fill" id="import-bar"></div></div>
          <div class="muted" id="import-meta-text"></div>
        </div>

        <div id="import-warning" class="muted hidden" style="color: #fbbf24;"></div>

        <div class="card-header" style="margin-top: 4px;">
          <h3 class="card-title" style="font-size: 0.9rem;">Persisted Videos (OPFS)</h3>
          <span class="muted" id="library-count">0 videos</span>
        </div>
        <div id="video-list" class="video-list">
          <div class="muted">No videos imported yet.</div>
        </div>
      </section>

      <section class="card">
        <div class="card-header">
          <h2 class="card-title">Diagnostics &amp; Offline Readiness</h2>
          <div class="btn-row">
            <button type="button" class="btn btn-primary" id="btn-verify">VERIFY OFFLINE READINESS</button>
            <button type="button" class="btn" id="btn-persist">Request Persistence</button>
            <button type="button" class="btn" id="btn-copy-diag">Copy Report</button>
            <button type="button" class="btn hidden" id="btn-apply-update">Apply Update</button>
          </div>
        </div>
        <div class="muted" id="diag-summary">Running initial probe…</div>
        <div id="diag-list" class="diag-list"></div>
      </section>
    </div>
  `;
}

async function refreshLibrary(): Promise<void> {
  const listEl = document.getElementById('video-list')!;
  const countEl = document.getElementById('library-count')!;
  const records = await listVideoRecords();
  const readyRecords = records.filter((r) => r.importState === 'Ready');
  countEl.textContent = `${readyRecords.length} ready (${records.length} total)`;

  if (records.length === 0) {
    listEl.innerHTML = `<div class="muted">No videos imported yet. Tap "Import Video to Persistent Storage" to test OPFS persistence.</div>`;
    return;
  }

  listEl.innerHTML = records
    .map((r) => {
      const progressText =
        r.currentTimeSec > 1
          ? `Resume at ${formatDuration(r.currentTimeSec)}`
          : r.watched
            ? 'Watched'
            : 'Unwatched';
      return `
        <div class="video-item" data-id="${escapeHtml(r.id)}">
          <div class="video-meta">
            <div class="video-name">${escapeHtml(r.title)}</div>
            <div class="video-sub">
              ${escapeHtml(r.importState)} · ${formatBytes(r.importedSizeBytes || r.sizeBytes)}
              ${r.durationSec ? ` · ${formatDuration(r.durationSec)}` : ''}
              · ${progressText}
              ${r.importThroughputMbps ? ` · ${r.importThroughputMbps.toFixed(1)} MB/s` : ''}
            </div>
          </div>
          <div class="btn-row">
            ${
              r.importState === 'Ready'
                ? `<button type="button" class="btn btn-primary" data-action="play" data-id="${escapeHtml(r.id)}" style="padding: 7px 12px; font-size: 0.82rem;">Play</button>`
                : ''
            }
            <button type="button" class="btn btn-danger" data-action="delete" data-id="${escapeHtml(r.id)}" style="padding: 7px 12px; font-size: 0.82rem;">Delete</button>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll<HTMLButtonElement>('button[data-action]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id!;
      const action = btn.dataset.action!;
      const rec = records.find((x) => x.id === id);
      if (!rec) return;

      if (action === 'play') {
        if (!rec.opfsPath) return;
        const file = await getOPFSFile(rec.opfsPath);
        if (!file) {
          alert('Stored file could not be read from OPFS. It may have been evicted by the OS.');
          return;
        }
        metrics.selectedVideoSizeBytes = rec.sizeBytes;
        metrics.importedVideoSizeBytes = file.size;
        metrics.importDurationMs = rec.importDurationMs;
        metrics.importThroughputMBps = rec.importThroughputMbps;
        player.loadFile(file, rec);
        void refreshDiagnostics();
      } else if (action === 'delete') {
        if (!confirm(`Delete "${rec.title}" from FlightOS storage? (Your original file in Files is not affected.)`)) {
          return;
        }
        if (rec.opfsPath) await deleteOPFSFile(rec.opfsPath);
        await deleteVideoRecord(rec.id);
        await refreshLibrary();
        void refreshDiagnostics();
      }
    });
  });
}

async function refreshDiagnostics(): Promise<void> {
  const snapshot = await runDiagnosticsProbe(metrics);
  lastProbe = snapshot;

  const pillMode = document.getElementById('pill-mode')!;
  pillMode.textContent = snapshot.isStandalone ? 'Standalone PWA' : 'Browser Tab';

  const pillOffline = document.getElementById('pill-offline')!;
  pillOffline.textContent = snapshot.sw.cacheReady && snapshot.sw.controlled ? 'Shell Cached' : 'Cache Not Verified';

  const storageSummary = document.getElementById('storage-summary')!;
  if (snapshot.storage.supported) {
    storageSummary.textContent = `Est. Free: ${formatBytes(snapshot.storage.remainingBytes)} / ${formatBytes(snapshot.storage.quotaBytes)}`;
  } else {
    storageSummary.textContent = 'Storage estimate unavailable';
  }

  const updateBtn = document.getElementById('btn-apply-update')!;
  updateBtn.classList.toggle('hidden', !snapshot.sw.waitingUpdate);

  const passCount = snapshot.items.filter((i) => i.status === 'PASS').length;
  const failCount = snapshot.items.filter((i) => i.status === 'FAIL').length;
  const warnCount = snapshot.items.filter((i) => i.status === 'WARNING').length;
  const summaryEl = document.getElementById('diag-summary')!;
  summaryEl.textContent = `Checked ${new Date(snapshot.timestamp).toLocaleTimeString()} — ${passCount} PASS · ${warnCount} WARNING · ${failCount} FAIL (Physical iPhone checks required before Flight Ready)`;

  const listEl = document.getElementById('diag-list')!;
  listEl.innerHTML = snapshot.items
    .map(
      (item) => `
      <div class="diag-row">
        <div class="diag-main">
          <div class="diag-label">${escapeHtml(item.label)}</div>
          <div class="diag-val">${escapeHtml(item.value)}</div>
          ${item.detail ? `<div class="diag-detail">${escapeHtml(item.detail)}</div>` : ''}
        </div>
        <span class="badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
      </div>
    `
    )
    .join('');
}

async function handleOpfsImport(file: File): Promise<void> {
  const warnEl = document.getElementById('import-warning')!;
  const boxEl = document.getElementById('import-box')!;
  const statusEl = document.getElementById('import-status-text')!;
  const barEl = document.getElementById('import-bar') as HTMLElement;
  const metaEl = document.getElementById('import-meta-text')!;

  warnEl.classList.add('hidden');
  warnEl.textContent = '';

  metrics.selectedVideoSizeBytes = file.size;

  // Ensure probe knows OPFS mode
  if (!lastProbe) await refreshDiagnostics();
  if (!lastProbe?.opfs.available || !lastProbe.opfs.preferredMode) {
    warnEl.textContent =
      'OPFS is unavailable in this browser context. Use "Play Directly from Files (No Copy)" as fallback.';
    warnEl.classList.remove('hidden');
    return;
  }

  // Request persistent storage (best effort)
  await requestPersistentStorage();

  // Check estimated storage before starting
  const est = await getStorageEstimate();
  const safetyMarginBytes = 256 * 1024 * 1024; // 256 MB safety margin
  if (est.remainingBytes !== null && file.size + safetyMarginBytes > est.remainingBytes) {
    warnEl.textContent = `Warning: Video (${formatBytes(file.size)}) plus safety margin exceeds estimated free browser storage (${formatBytes(est.remainingBytes)}). Temporary duplicate storage exists while importing from Files. Attempting import anyway — it will fail safely if out of space.`;
    warnEl.classList.remove('hidden');
  } else {
    warnEl.textContent =
      'Note: Importing copies the video into FlightOS storage. Your original file in Files is never deleted automatically.';
    warnEl.classList.remove('hidden');
  }

  const id = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const record: VideoRecord = {
    id,
    title: file.name.replace(/\.[^.]+$/, ''),
    fileName: file.name,
    mimeType: file.type || 'video/mp4',
    sizeBytes: file.size,
    importedSizeBytes: 0,
    storageMode: lastProbe.opfs.preferredMode,
    opfsPath: null,
    importState: 'Importing',
    importDurationMs: null,
    importThroughputMbps: null,
    durationSec: null,
    width: null,
    height: null,
    codecInfo: null,
    currentTimeSec: 0,
    playbackRate: 1,
    watched: false,
    addedAt: Date.now(),
    lastPlayedAt: null,
  };

  await saveVideoRecord(record);
  await refreshLibrary();

  currentImportAbort = new AbortController();
  boxEl.classList.remove('hidden');
  statusEl.textContent = `Importing "${file.name}"…`;
  barEl.style.width = '0%';
  metaEl.textContent = `0 / ${formatBytes(file.size)}`;

  try {
    const res = await importFileToOPFS(
      file,
      id,
      lastProbe.opfs.preferredMode,
      (p) => {
        barEl.style.width = `${p.percent.toFixed(1)}%`;
        statusEl.textContent = `Importing "${file.name}" (${p.percent.toFixed(1)}%)`;
        metaEl.textContent = `${formatBytes(p.writtenBytes)} / ${formatBytes(p.totalBytes)} · ${p.throughputMBps.toFixed(1)} MB/s`;
      },
      currentImportAbort.signal
    );

    statusEl.textContent = 'Verifying stored media…';
    record.importState = 'Ready';
    record.opfsPath = res.opfsPath;
    record.importedSizeBytes = res.sizeBytes;
    record.importDurationMs = res.durationMs;
    record.importThroughputMbps = res.throughputMBps;
    await saveVideoRecord(record);

    metrics.importedVideoSizeBytes = res.sizeBytes;
    metrics.importDurationMs = res.durationMs;
    metrics.importThroughputMBps = res.throughputMBps;

    boxEl.classList.add('hidden');
    await refreshLibrary();
    await refreshDiagnostics();

    // Immediately load the verified OPFS file into the player
    const storedFile = await getOPFSFile(res.opfsPath);
    if (storedFile) {
      player.loadFile(storedFile, record);
    }
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    record.importState = isAbort ? 'Cancelled' : 'Failed';
    await saveVideoRecord(record);
    boxEl.classList.add('hidden');
    warnEl.textContent = isAbort
      ? 'Import cancelled. Incomplete temporary data was cleaned up.'
      : `Import failed: ${err instanceof Error ? err.message : String(err)}`;
    warnEl.classList.remove('hidden');
    await refreshLibrary();
    await refreshDiagnostics();
  } finally {
    currentImportAbort = null;
  }
}

function handleDirectPlay(file: File): void {
  metrics.selectedVideoSizeBytes = file.size;
  const sessionRecord: VideoRecord = {
    id: `direct_${Date.now()}`,
    title: `${file.name} (Session-Only)`,
    fileName: file.name,
    mimeType: file.type || 'video/mp4',
    sizeBytes: file.size,
    importedSizeBytes: 0,
    storageMode: 'direct-files',
    opfsPath: null,
    importState: 'Ready',
    importDurationMs: null,
    importThroughputMbps: null,
    durationSec: null,
    width: null,
    height: null,
    codecInfo: null,
    currentTimeSec: 0,
    playbackRate: 1,
    watched: false,
    addedAt: Date.now(),
    lastPlayedAt: null,
  };
  player.loadFile(file, sessionRecord);
  void refreshDiagnostics();
}

async function bootstrap(): Promise<void> {
  renderShell();

  player = new FlightVideoPlayer(document.getElementById('player-mount')!, {
    onProgressSave: (videoId, patch) => {
      void updatePlaybackProgress(videoId, patch).then(() => refreshLibrary());
    },
    onMetricsUpdate: (patch) => {
      Object.assign(metrics, patch);
      void refreshDiagnostics();
    },
  });

  // Register Service Worker
  await registerServiceWorker();

  // Clean up any interrupted/orphan OPFS files from a prior crashed import
  const existing = await listVideoRecords();
  const validPaths = new Set(
    existing
      .filter((r) => r.importState === 'Ready' && r.opfsPath)
      .map((r) => r.opfsPath as string)
  );
  await cleanupOrphanOPFSFiles(validPaths);

  // Wire buttons
  const inputOpfs = document.getElementById('file-input-opfs') as HTMLInputElement;
  const inputDirect = document.getElementById('file-input-direct') as HTMLInputElement;

  document.getElementById('btn-import-opfs')!.addEventListener('click', () => {
    inputOpfs.value = '';
    inputOpfs.click();
  });
  document.getElementById('btn-play-direct')!.addEventListener('click', () => {
    inputDirect.value = '';
    inputDirect.click();
  });

  inputOpfs.addEventListener('change', () => {
    const file = inputOpfs.files?.[0];
    if (file) void handleOpfsImport(file);
  });
  inputDirect.addEventListener('change', () => {
    const file = inputDirect.files?.[0];
    if (file) handleDirectPlay(file);
  });

  document.getElementById('btn-cancel-import')!.addEventListener('click', () => {
    currentImportAbort?.abort();
  });

  document.getElementById('btn-verify')!.addEventListener('click', () => {
    void refreshDiagnostics();
  });

  document.getElementById('btn-persist')!.addEventListener('click', async () => {
    const res = await requestPersistentStorage();
    alert(
      res.supported
        ? res.granted
          ? 'Persistent storage GRANTED by browser.'
          : 'Persistent storage was NOT granted by browser (common before Add to Home Screen on iOS).'
        : 'Persistent storage API is not supported in this browser.'
    );
    await refreshDiagnostics();
  });

  document.getElementById('btn-copy-diag')!.addEventListener('click', async () => {
    if (!lastProbe) await refreshDiagnostics();
    const report = {
      version: '0.1.0-probe',
      checkedAt: new Date().toISOString(),
      standalone: lastProbe?.isStandalone,
      items: lastProbe?.items.map((i) => ({
        id: i.id,
        label: i.label,
        status: i.status,
        value: i.value,
      })),
    };
    const text = JSON.stringify(report, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      alert('Diagnostics report copied to clipboard.');
    } catch {
      prompt('Copy diagnostics report:', text);
    }
  });

  document.getElementById('btn-apply-update')!.addEventListener('click', async () => {
    const applied = await applyWaitingUpdate();
    if (applied) {
      window.location.reload();
    }
  });

  await refreshLibrary();
  await refreshDiagnostics();
}

void bootstrap();
