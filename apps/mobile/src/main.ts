import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import '@fontsource/jetbrains-mono/500.css';
import '@fontsource/jetbrains-mono/700.css';
import './styles.css';

import { runDiagnosticsProbe, type ProbeSnapshot } from './diagnostics/probe';
import {
  installGamePackage,
  uninstallGame,
  verifyInstalledGames,
} from './games/game-installer';
import { FlightGameRuntime } from './games/runtime';
import { FlightVideoPlayer } from './player/video-player';
import {
  deleteVideoRecord,
  getKV,
  listGameRecords,
  listGameSaves,
  listVideoRecords,
  putGameSave,
  saveGameRecord,
  saveVideoRecord,
  setKV,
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
import { DirectSyncClient } from './sync/direct-sync';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type DiagnosticStatus,
  type FlightConfig,
  type InstalledGameRecord,
  type PlaybackMetrics,
  type VideoRecord,
} from './types';
import {
  computeFlightStatus,
  defaultFlightConfig,
  formatHoursMinutes,
  formatVietnameseDuration,
} from './utils/flight-clock';
import { escapeHtml, formatBytes, formatDuration } from './utils/format';
import { ICONS } from './utils/icons';

type AppMode = 'video' | 'games';
type VideoTab = 'library' | 'import' | 'offline' | 'settings';
type GamesTab = 'home' | 'games' | 'flight' | 'profile';
type LibraryFilter = 'recent' | 'unwatched' | 'favorites' | 'playlists' | 'channels';
type LibrarySort = 'date' | 'title' | 'duration' | 'size';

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

let appMode: AppMode = 'video'; // Video is the default mode until games are implemented
let videoTab: VideoTab = 'library';
let gamesTab: GamesTab = 'flight';
let libraryFilter: LibraryFilter = 'recent';
let librarySort: LibrarySort = 'date';
let searchQuery = '';
let multiSelectMode = false;
const selectedIds = new Set<string>();
let showAdvancedDiag = false;
let flightViewSpeed = 1;

let settings: AppSettings = { ...DEFAULT_SETTINGS };
let flightConfig: FlightConfig = defaultFlightConfig();
let videos: VideoRecord[] = [];
let games: InstalledGameRecord[] = [];
let gameSearchQuery = '';
let gameFilterFavOnly = false;
let gameReadiness = { total: 0, verifiedFiles: 0, runtimeVerified: 0, incomplete: 0, totalBytes: 0 };
let gameInstallProgress: { active: boolean; text: string; percent: number } = {
  active: false,
  text: '',
  percent: 0,
};
let currentGameInstallAbort: AbortController | null = null;
let lastProbe: ProbeSnapshot | null = null;
let verifiedOpfsCount = 0;
let currentImportAbort: AbortController | null = null;
let gameRuntime: FlightGameRuntime;
let importStatus: {
  active: boolean;
  fileName: string;
  percent: number;
  writtenBytes: number;
  totalBytes: number;
  throughputMBps: number;
  warning: string;
} = {
  active: false,
  fileName: '',
  percent: 0,
  writtenBytes: 0,
  totalBytes: 0,
  throughputMBps: 0,
  warning: '',
};

let player: FlightVideoPlayer;
let flightTickTimer: ReturnType<typeof setInterval> | null = null;
let directSync: DirectSyncClient;
let syncToastText = '';
let syncToastTimer: ReturnType<typeof setTimeout> | null = null;
let showSyncDiag = false;
let showOfflineSdp = false;
let offlineAnswerOutput = '';

function showSyncToast(msg: string): void {
  syncToastText = msg;
  if (syncToastTimer) clearTimeout(syncToastTimer);
  syncToastTimer = setTimeout(() => {
    syncToastText = '';
    renderApp();
  }, 4500);
  renderApp();
}

function badgeClass(status: DiagnosticStatus): string {
  return status === 'REQUIRES PHYSICAL DEVICE TEST' ? 'badge-PHYSICAL' : `badge-${status}`;
}

function applyTheme(): void {
  document.documentElement.dataset.oled = String(settings.pureBlackBg);
}

async function saveSettings(patch: Partial<AppSettings>): Promise<void> {
  settings = { ...settings, ...patch };
  applyTheme();
  player?.updateSettings(settings);
  await setKV('flightos_settings', settings);
}

async function saveFlightConfig(patch: Partial<FlightConfig>): Promise<void> {
  flightConfig = { ...flightConfig, ...patch };
  await setKV('flightos_flight_config', flightConfig);
}

function getReadyVideos(): VideoRecord[] {
  return videos.filter((v) => v.importState === 'Ready');
}

function getFilteredVideos(): VideoRecord[] {
  const ready = getReadyVideos();
  const q = searchQuery.trim().toLowerCase();
  const filtered = ready.filter((v) => {
    if (q) {
      const hay = `${v.title} ${v.fileName} ${v.playlist || ''} ${v.channel || ''} ${v.category || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (libraryFilter === 'unwatched') return !v.watched;
    if (libraryFilter === 'favorites') return Boolean(v.favorite);
    if (libraryFilter === 'playlists') return Boolean(v.playlist);
    if (libraryFilter === 'channels') return Boolean(v.channel);
    return true;
  });

  return filtered.sort((a, b) => {
    if (librarySort === 'title') return a.title.localeCompare(b.title, 'vi');
    if (librarySort === 'duration') return (b.durationSec ?? 0) - (a.durationSec ?? 0);
    if (librarySort === 'size') return (b.importedSizeBytes || b.sizeBytes) - (a.importedSizeBytes || a.sizeBytes);
    return b.addedAt - a.addedAt;
  });
}

function computeLibraryTotals() {
  const ready = getReadyVideos();
  let totalDur = 0;
  let unwatchedDur = 0;
  let totalBytes = 0;
  for (const v of ready) {
    const dur = v.durationSec ?? 0;
    totalDur += dur;
    if (!v.watched) {
      unwatchedDur += Math.max(0, dur - (v.currentTimeSec || 0));
    }
    totalBytes += v.importedSizeBytes || v.sizeBytes || 0;
  }
  return { count: ready.length, totalDur, unwatchedDur, totalBytes };
}

async function verifyOpfsReadability(): Promise<number> {
  const ready = getReadyVideos();
  let ok = 0;
  for (const r of ready) {
    if (!r.opfsPath) continue;
    const f = await getOPFSFile(r.opfsPath);
    if (f && f.size === (r.importedSizeBytes || r.sizeBytes)) {
      ok++;
    }
  }
  verifiedOpfsCount = ok;
  return ok;
}

async function playVideoRecord(rec: VideoRecord): Promise<void> {
  if (!rec.opfsPath) return;
  const file = await getOPFSFile(rec.opfsPath);
  if (!file) {
    alert('Không thể đọc tệp video từ OPFS. Hệ điều hành có thể đã dọn bộ nhớ tạm.');
    return;
  }
  metrics.selectedVideoSizeBytes = rec.sizeBytes;
  metrics.importedVideoSizeBytes = file.size;
  metrics.importDurationMs = rec.importDurationMs;
  metrics.importThroughputMBps = rec.importThroughputMbps;
  player.loadFile(file, rec);
}

async function captureQuickThumbnail(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.preload = 'metadata';
    const done = (val?: string) => {
      URL.revokeObjectURL(url);
      v.removeAttribute('src');
      v.load();
      resolve(val);
    };
    const timer = window.setTimeout(() => done(undefined), 3500);
    v.onloadeddata = () => {
      try {
        v.currentTime = Math.min(2, (v.duration || 0) * 0.1);
      } catch {
        clearTimeout(timer);
        done(undefined);
      }
    };
    v.onseeked = () => {
      clearTimeout(timer);
      try {
        const w = 320;
        const h = Math.round((v.videoHeight / Math.max(1, v.videoWidth)) * w) || 180;
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return done(undefined);
        ctx.drawImage(v, 0, 0, w, h);
        done(canvas.toDataURL('image/jpeg', 0.65));
      } catch {
        done(undefined);
      }
    };
    v.onerror = () => {
      clearTimeout(timer);
      done(undefined);
    };
    v.src = url;
  });
}

async function handleOpfsImport(file: File): Promise<void> {
  metrics.selectedVideoSizeBytes = file.size;
  if (!lastProbe) lastProbe = await runDiagnosticsProbe(metrics);
  if (!lastProbe.opfs.available || !lastProbe.opfs.preferredMode) {
    importStatus.warning =
      'Trình duyệt hiện tại không hỗ trợ OPFS. Hãy dùng "Phát trực tiếp từ Tệp (không sao chép)".';
    renderApp();
    return;
  }

  await requestPersistentStorage();
  const est = await getStorageEstimate();
  const margin = 256 * 1024 * 1024;
  if (est.remainingBytes !== null && file.size + margin > est.remainingBytes) {
    importStatus.warning = `Cảnh báo: Video (${formatBytes(file.size)}) gần vượt dung lượng trống ước tính (${formatBytes(est.remainingBytes)}). Đang thử nhập an toàn...`;
  } else {
    importStatus.warning = 'Lưu ý: Tệp gốc trong ứng dụng Tệp của bạn không bao giờ bị tự động xóa.';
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
    playbackRate: settings.defaultPlaybackRate || 1,
    watched: false,
    addedAt: Date.now(),
    lastPlayedAt: null,
  };

  await saveVideoRecord(record);
  videos = await listVideoRecords();

  currentImportAbort = new AbortController();
  importStatus.active = true;
  importStatus.fileName = file.name;
  importStatus.percent = 0;
  importStatus.writtenBytes = 0;
  importStatus.totalBytes = file.size;
  importStatus.throughputMBps = 0;
  renderApp();

  try {
    const res = await importFileToOPFS(
      file,
      id,
      lastProbe.opfs.preferredMode,
      (p) => {
        importStatus.percent = p.percent;
        importStatus.writtenBytes = p.writtenBytes;
        importStatus.totalBytes = p.totalBytes;
        importStatus.throughputMBps = p.throughputMBps;
        const bar = document.getElementById('live-import-bar');
        const pct = document.getElementById('live-import-pct');
        const meta = document.getElementById('live-import-meta');
        if (bar) bar.style.width = `${p.percent.toFixed(1)}%`;
        if (pct) pct.textContent = `${p.percent.toFixed(0)}%`;
        if (meta) {
          meta.textContent = `${formatBytes(p.writtenBytes)} / ${formatBytes(p.totalBytes)} · ${p.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong`;
        }
      },
      currentImportAbort.signal
    );

    const storedFile = await getOPFSFile(res.opfsPath);
    const thumb = storedFile ? await captureQuickThumbnail(storedFile) : undefined;

    record.importState = 'Ready';
    record.opfsPath = res.opfsPath;
    record.importedSizeBytes = res.sizeBytes;
    record.importDurationMs = res.durationMs;
    record.importThroughputMbps = res.throughputMBps;
    record.thumbnailDataUrl = thumb;
    record.offlineVerifiedAt = Date.now();
    await saveVideoRecord(record);

    metrics.importedVideoSizeBytes = res.sizeBytes;
    metrics.importDurationMs = res.durationMs;
    metrics.importThroughputMBps = res.throughputMBps;

    importStatus.active = false;
    videos = await listVideoRecords();
    await verifyOpfsReadability();
    lastProbe = await runDiagnosticsProbe(metrics);
    videoTab = 'library';
    renderApp();

    if (storedFile) {
      player.loadFile(storedFile, record);
    }
  } catch (err) {
    const isAbort = err instanceof DOMException && err.name === 'AbortError';
    record.importState = isAbort ? 'Cancelled' : 'Failed';
    await saveVideoRecord(record);
    importStatus.active = false;
    importStatus.warning = isAbort
      ? 'Đã hủy nhập video. Dữ liệu tạm chưa hoàn tất đã được dọn sạch.'
      : `Nhập thất bại: ${err instanceof Error ? err.message : String(err)}`;
    videos = await listVideoRecords();
    lastProbe = await runDiagnosticsProbe(metrics);
    renderApp();
  } finally {
    currentImportAbort = null;
  }
}

function handleDirectPlay(file: File): void {
  metrics.selectedVideoSizeBytes = file.size;
  const sessionRecord: VideoRecord = {
    id: `direct_${Date.now()}`,
    title: `${file.name} (Phát trực tiếp)`,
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
}

/* ==================== RENDERERS ==================== */

function renderModeSwitch(): string {
  return `
    <div class="mode-switch" role="tablist" aria-label="Chế độ FlightOS">
      <button type="button" class="mode-btn ${appMode === 'games' ? 'active-games' : ''}" data-mode="games">
        ${ICONS.gamepad} Games
      </button>
      <button type="button" class="mode-btn ${appMode === 'video' ? 'active-video' : ''}" data-mode="video">
        ${ICONS.video} Video
      </button>
    </div>
  `;
}

function renderVideoLibrary(): string {
  const ready = getReadyVideos();
  const totals = computeLibraryTotals();
  const continueVid = [...ready]
    .filter((v) => !v.watched && v.currentTimeSec > 2)
    .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))[0];

  const list = getFilteredVideos();
  const estFree = lastProbe?.storage.supported ? formatBytes(lastProbe.storage.remainingBytes) : 'Chưa rõ';

  const heroHtml = continueVid
    ? (() => {
        const dur = continueVid.durationSec || 0;
        const pct = dur > 0 ? Math.min(100, (continueVid.currentTimeSec / dur) * 100) : 0;
        const remSec = Math.max(0, dur - continueVid.currentTimeSec);
        return `
          <div class="eyebrow-muted">XEM TIẾP</div>
          <div class="hero-card" data-play-id="${escapeHtml(continueVid.id)}">
            <div class="hero-thumb">
              ${
                continueVid.thumbnailDataUrl
                  ? `<img src="${continueVid.thumbnailDataUrl}" alt="" loading="lazy" />`
                  : `<div class="thumb-placeholder">${ICONS.videoTab}<span class="muted">${escapeHtml(continueVid.fileName)}</span></div>`
              }
              <span class="thumb-badge">${formatDuration(continueVid.currentTimeSec)} / ${formatDuration(dur)}</span>
            </div>
            <div class="progress-track"><div class="progress-fill-video" style="width:${pct.toFixed(1)}%"></div></div>
            <div style="font-size:16px;font-weight:700;">${escapeHtml(continueVid.title)}</div>
            <div class="muted">
              Còn ${formatVietnameseDuration(remSec)}
              ${continueVid.height ? ` · ${continueVid.height}p` : ''}
              · ${formatBytes(continueVid.importedSizeBytes || continueVid.sizeBytes)}
            </div>
          </div>
        `;
      })()
    : '';

  const listHtml =
    list.length === 0
      ? `<div class="card" style="text-align:center;padding:24px 16px;">
           <div style="font-weight:700;font-size:15px;">${ready.length === 0 ? 'Chưa có video nào trong máy' : 'Không tìm thấy video phù hợp'}</div>
           <div class="muted">${ready.length === 0 ? 'Chuyển sang tab Nhập để thêm video MP4 từ Tệp vào bộ nhớ offline.' : 'Thử đổi bộ lọc hoặc từ khóa tìm kiếm.'}</div>
           ${ready.length === 0 ? `<button type="button" class="btn btn-video" id="btn-go-import">Nhập video ngay</button>` : ''}
         </div>`
      : list
          .map((v) => {
            const dur = v.durationSec || 0;
            const pct = dur > 0 ? Math.min(100, (v.currentTimeSec / dur) * 100) : 0;
            const checked = selectedIds.has(v.id);
            return `
              <div class="video-row">
                ${
                  multiSelectMode
                    ? `<input type="checkbox" class="multi-chk" data-id="${escapeHtml(v.id)}" ${checked ? 'checked' : ''} style="width:20px;height:20px;accent-color:var(--video);" />`
                    : ''
                }
                <div class="video-thumb" data-play-id="${escapeHtml(v.id)}">
                  ${
                    v.thumbnailDataUrl
                      ? `<img src="${v.thumbnailDataUrl}" alt="" loading="lazy" />`
                      : `<div class="thumb-placeholder">${ICONS.video}</div>`
                  }
                  ${dur > 0 ? `<span class="thumb-badge">${formatDuration(dur)}</span>` : ''}
                </div>
                <div class="video-info" data-play-id="${escapeHtml(v.id)}">
                  <div class="video-title">${escapeHtml(v.title)}</div>
                  <div class="muted">
                    ${v.height ? `${v.height}p · ` : ''}${formatBytes(v.importedSizeBytes || v.sizeBytes)}
                    ${v.watched ? ' · Đã xem' : ''}
                    ${v.playlist ? ` · ${escapeHtml(v.playlist)}` : ''}
                    ${v.channel ? ` · ${escapeHtml(v.channel)}` : ''}
                  </div>
                  ${
                    pct > 1 && !v.watched
                      ? `<div class="progress-track"><div class="progress-fill-video" style="width:${pct.toFixed(1)}%"></div></div>`
                      : ''
                  }
                </div>
                <div class="video-actions">
                  <button type="button" class="icon-ghost" data-fav-id="${escapeHtml(v.id)}" aria-label="Yêu thích">
                    ${v.favorite ? ICONS.starFilled : ICONS.star}
                  </button>
                  <button type="button" class="icon-ghost" data-edit-id="${escapeHtml(v.id)}" aria-label="Sửa thông tin" style="font-size:12px;">⋯</button>
                </div>
              </div>
            `;
          })
          .join('');

  return `
    ${renderModeSwitch()}
    <div class="row">
      <div>
        <div class="eyebrow">LƯU TRÊN MÁY</div>
        <h1 class="page-title">Video của bạn</h1>
      </div>
      <button type="button" class="btn btn-sm" id="btn-toggle-multi">${multiSelectMode ? 'Xong' : 'Chọn nhiều'}</button>
    </div>

    <div class="card" style="padding:12px 14px;gap:6px;">
      <div class="row">
        <span class="muted">Tổng offline: <strong style="color:var(--text)">${totals.count} video</strong> (${formatVietnameseDuration(totals.totalDur)})</span>
        <span class="mono muted">${formatBytes(totals.totalBytes)}</span>
      </div>
      <div class="row">
        <span class="muted">Chưa xem: <strong style="color:var(--video)">${formatVietnameseDuration(totals.unwatchedDur)}</strong></span>
        <span class="muted">Trống ước tính: ${estFree}</span>
      </div>
    </div>

    ${heroHtml}

    <div class="search-bar">
      <div class="search-wrap">
        ${ICONS.search}
        <input type="search" id="lib-search" class="input-box" placeholder="Tìm video, danh sách, kênh..." value="${escapeHtml(searchQuery)}" />
      </div>
      <select id="lib-sort" class="select-box" style="width:auto;min-width:118px;" aria-label="Sắp xếp">
        <option value="date" ${librarySort === 'date' ? 'selected' : ''}>Mới thêm</option>
        <option value="title" ${librarySort === 'title' ? 'selected' : ''}>Tên A–Z</option>
        <option value="duration" ${librarySort === 'duration' ? 'selected' : ''}>Thời lượng</option>
        <option value="size" ${librarySort === 'size' ? 'selected' : ''}>Dung lượng</option>
      </select>
    </div>

    <div class="chips-row">
      ${(
        [
          ['recent', 'Mới thêm'],
          ['unwatched', 'Chưa xem'],
          ['favorites', 'Yêu thích'],
          ['playlists', 'Danh sách'],
          ['channels', 'Kênh / Nguồn'],
        ] as [LibraryFilter, string][]
      )
        .map(
          ([k, label]) =>
            `<button type="button" class="chip ${libraryFilter === k ? 'active-video' : ''}" data-filter="${k}">${label}</button>`
        )
        .join('')}
    </div>

    ${
      multiSelectMode
        ? `<div class="row card" style="padding:10px 12px;">
             <span class="muted">Đã chọn ${selectedIds.size} video</span>
             <div style="display:flex;gap:8px;">
               <button type="button" class="btn btn-sm" id="btn-bulk-playlist">Gán danh sách</button>
               <button type="button" class="btn btn-sm btn-danger" id="btn-bulk-delete">Xóa đã chọn</button>
             </div>
           </div>`
        : ''
    }

    <div style="display:flex;flex-direction:column;gap:4px;">${listHtml}</div>
  `;
}

function renderDirectSyncStatusBar(): string {
  if (!directSync) return '';
  const st = directSync.connectionState;
  const tr = directSync.activeTransfer;
  const dotColor =
    st === 'connected'
      ? 'var(--ok)'
      : st === 'signaling' || st === 'connecting' || st === 'authenticating'
        ? 'var(--games)'
        : st === 'error'
          ? 'var(--fail)'
          : 'var(--muted)';
  const label =
    st === 'connected'
      ? `Desktop: ${directSync.activeDesktop?.desktopName || 'Đã kết nối'}`
      : st === 'signaling'
        ? 'Đang tìm Desktop...'
        : st === 'connecting' || st === 'authenticating'
          ? 'Đang xác thực kết nối...'
          : st === 'error'
            ? 'Lỗi kết nối Desktop'
            : directSync.pairedDesktops.length > 0
              ? 'Desktop ngoại tuyến'
              : 'Chưa ghép đôi Desktop';

  const transferBadge =
    tr && (tr.stage === 'transferring' || tr.stage === 'verifying' || tr.stage === 'installing')
      ? `<span class="mono" style="font-size:11px;color:var(--video);font-weight:700;">${tr.stage === 'verifying' ? 'Xác minh...' : tr.stage === 'installing' ? 'Đang cài...' : `${tr.percent.toFixed(0)}% · ${(tr.speedBytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`}</span>`
      : '';

  return `
    <button type="button" id="btn-sync-pill" style="display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 12px;border-radius:12px;border:1px solid var(--border);background:var(--surface);color:var(--text);font-size:12px;cursor:pointer;text-align:left;">
      <span style="display:flex;align-items:center;gap:8px;min-width:0;">
        <span style="width:8px;height:8px;border-radius:50%;background:${dotColor};flex-shrink:0;"></span>
        <span style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(label)}</span>
      </span>
      ${transferBadge || '<span class="muted" style="font-size:11px;">Đồng bộ ▸</span>'}
    </button>
    ${syncToastText ? `<div class="card" style="padding:10px 12px;border-color:rgba(111,195,255,0.45);font-size:12.5px;color:var(--video);">${escapeHtml(syncToastText)}</div>` : ''}
  `;
}

function renderDirectSyncSection(): string {
  if (!directSync) return '';
  const st = directSync.connectionState;
  const tr = directSync.activeTransfer;
  const diag = directSync.diagnostics;
  const paired = directSync.pairedDesktops;
  const cps = directSync.checkpoints;

  const etaText = (sec: number | null) => {
    if (sec === null || !Number.isFinite(sec) || sec <= 0) return '—';
    if (sec < 60) return `${Math.ceil(sec)}s`;
    return `${Math.floor(sec / 60)}p ${Math.ceil(sec % 60)}s`;
  };

  return `
    <div class="eyebrow-muted">KẾT NỐI TRỰC TIẾP DESKTOP (DIRECT SYNC)</div>
    <div class="card" style="gap:12px;">
      <div class="row">
        <div style="flex:1;">
          <div style="font-weight:700;font-size:15px;">Đồng bộ thẳng vào FlightOS</div>
          <div class="muted" style="font-size:12px;">Nhận video &amp; cài game trực tiếp qua Wi-Fi (WebRTC LAN), không cần qua ứng dụng Tệp.</div>
        </div>
        <span class="badge ${st === 'connected' ? 'badge-PASS' : st === 'error' ? 'badge-FAIL' : 'badge-WARNING'}">${escapeHtml(st.toUpperCase())}</span>
      </div>

      ${
        tr && tr.stage !== 'idle'
          ? `<div style="padding:12px;border-radius:12px;background:var(--bg);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
              <div class="row">
                <div style="font-weight:700;font-size:13.5px;flex:1;word-break:break-word;">${tr.kind === 'game' ? '🎮' : '🎬'} ${escapeHtml(tr.title)}</div>
                <span class="mono" style="color:var(--video);font-weight:700;">${tr.percent.toFixed(0)}%</span>
              </div>
              <div class="progress-track"><div class="progress-fill-video" style="width:${tr.percent.toFixed(1)}%"></div></div>
              <div class="row" style="font-size:11.5px;">
                <span class="muted">${formatBytes(tr.receivedBytes)} / ${formatBytes(tr.totalBytes)} · ${(tr.speedBytesPerSec / (1024 * 1024)).toFixed(2)} MB/s · Còn ${etaText(tr.etaSec)}</span>
                ${
                  tr.stage === 'transferring' || tr.stage === 'preparing'
                    ? '<button type="button" class="btn btn-sm btn-danger" id="btn-sync-cancel">Hủy</button>'
                    : ''
                }
              </div>
              <div class="muted" style="font-size:11.5px;">${escapeHtml(tr.detail)}</div>
            </div>`
          : ''
      }

      ${
        cps.length > 0
          ? `<div style="padding:10px;border-radius:10px;background:rgba(255,179,71,0.08);border:1px solid rgba(255,179,71,0.35);display:flex;flex-direction:column;gap:6px;">
              <div style="font-size:12px;font-weight:700;color:var(--games);">Bản tải dở có thể tiếp tục (${cps.length})</div>
              ${cps
                .map(
                  (c) => `
                  <div class="row" style="font-size:12px;">
                    <span style="flex:1;word-break:break-word;">${escapeHtml(c.title)} (${formatBytes(c.receivedBytes)} / ${formatBytes(c.sizeBytes)})</span>
                    <button type="button" class="btn btn-sm" data-clear-cp="${escapeHtml(c.rootHash)}">Xóa tạm</button>
                  </div>`
                )
                .join('')}
              <div class="muted" style="font-size:11px;">Gửi lại tệp từ Desktop sẽ tự động tiếp tục từ phần đã lưu.</div>
            </div>`
          : ''
      }

      ${
        paired.length > 0
          ? `<div style="display:flex;flex-direction:column;gap:8px;">
              <div class="eyebrow-muted">DESKTOP ĐÃ GHÉP ĐÔI</div>
              ${paired
                .map((d) => {
                  const isActive = directSync.activeDesktop?.deviceId === d.deviceId && st === 'connected';
                  return `
                    <div style="padding:10px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--border);display:flex;flex-direction:column;gap:8px;">
                      <div class="row">
                        <div style="flex:1;">
                          <div style="font-weight:700;font-size:13.5px;">${escapeHtml(d.desktopName)}</div>
                          <div class="muted" style="font-size:11.5px;">ID: ${escapeHtml(d.deviceId)} · LAN: ${escapeHtml(d.lanIp || 'Tự động')}${d.lastConnectedAt ? ` · Lần cuối: ${new Date(d.lastConnectedAt).toLocaleTimeString()}` : ''}</div>
                        </div>
                      </div>
                      <div class="row" style="gap:6px;flex-wrap:wrap;">
                        ${
                          isActive
                            ? '<button type="button" class="btn btn-sm" id="btn-sync-disconnect">Ngắt kết nối</button>'
                            : `<button type="button" class="btn btn-sm btn-video" data-sync-reconnect="${escapeHtml(d.deviceId)}">Kết nối lại</button>`
                        }
                        <button type="button" class="btn btn-sm btn-danger" data-sync-forget="${escapeHtml(d.deviceId)}">Quên thiết bị</button>
                      </div>
                    </div>
                  `;
                })
                .join('')}
            </div>`
          : ''
      }

      <div style="display:flex;flex-direction:column;gap:8px;padding-top:6px;border-top:1px solid var(--border);">
        <div class="eyebrow-muted">GHÉP ĐÔI THIẾT BỊ MỚI</div>
        <div class="muted" style="font-size:12px;">Mở mục <strong>Thiết bị (Devices)</strong> trên FlightOS Desktop, quét mã QR bằng Camera iPhone hoặc nhập mã 8 ký tự bên dưới:</div>
        <div class="row" style="gap:8px;">
          <input id="input-pair-code" class="input-box mono" placeholder="VD: AB12-CD34" style="flex:1;text-transform:uppercase;" autocomplete="off" />
          <button type="button" class="btn btn-video" id="btn-pair-short-code">Ghép đôi</button>
        </div>
        <details style="font-size:12px;">
          <summary class="muted" style="cursor:pointer;">Nhập chuỗi ghép đôi thủ công (khi không có QR)</summary>
          <div style="display:flex;flex-direction:column;gap:8px;margin-top:8px;">
            <textarea id="input-pair-manual" class="input-box mono" rows="2" placeholder="Dán chuỗi ghép đôi hoặc URL #pair=... từ Desktop"></textarea>
            <button type="button" class="btn btn-sm" id="btn-pair-manual">Xác nhận ghép đôi thủ công</button>
          </div>
        </details>
      </div>

      <div class="row" style="padding-top:6px;border-top:1px solid var(--border);flex-wrap:wrap;gap:8px;">
        <label style="display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);">
          <input type="checkbox" id="chk-wake-lock" ${directSync.wakeLockEnabled ? 'checked' : ''} />
          Giữ sáng màn hình khi truyền tệp lớn ${diag.wakeLockActive ? '(Đang bật)' : ''}
        </label>
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-sm" id="btn-toggle-sync-diag">${showSyncDiag ? 'Ẩn chẩn đoán' : 'Chẩn đoán'}</button>
          <button type="button" class="btn btn-sm" id="btn-toggle-offline-sdp">${showOfflineSdp ? 'Ẩn Offline SDP' : 'Offline SDP'}</button>
        </div>
      </div>

      ${
        showSyncDiag
          ? `<div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--border);font-size:11.5px;display:flex;flex-direction:column;gap:4px;">
              <div><strong>Trạng thái:</strong> ${escapeHtml(diag.connectionState)} · <strong>ICE:</strong> ${escapeHtml(diag.iceState)}</div>
              <div><strong>LAN STUN:</strong> <span class="mono">${escapeHtml(diag.localStun || '—')}</span></div>
              <div><strong>Signaling (mã hóa AES-GCM):</strong> <span class="mono">${escapeHtml(diag.signalingBroker || 'Chưa kết nối')}</span></div>
              <div><strong>Wake Lock:</strong> ${diag.wakeLockSupported ? (diag.wakeLockActive ? 'Đang giữ sáng' : 'Hỗ trợ') : 'Không hỗ trợ trên trình duyệt này'}</div>
              ${diag.lifecycleNote ? `<div style="color:var(--games);">${escapeHtml(diag.lifecycleNote)}</div>` : ''}
              ${diag.lastError ? `<div style="color:var(--fail);"><strong>Lỗi gần nhất:</strong> ${escapeHtml(diag.lastError)}</div>` : ''}
              <div class="muted" style="margin-top:4px;">Lưu ý iOS: PWA cần giữ mở ở tiền cảnh khi truyền tệp lớn. Nếu khóa màn hình, tiến trình sẽ lưu điểm khôi phục để tiếp tục khi mở lại.</div>
            </div>`
          : ''
      }

      ${
        showOfflineSdp && paired.length > 0
          ? `<div style="padding:10px;border-radius:10px;background:var(--bg);border:1px solid var(--border);font-size:12px;display:flex;flex-direction:column;gap:8px;">
              <div style="font-weight:700;">Chế độ Signaling 100% Offline (không cần Internet)</div>
              <textarea id="input-offline-offer" class="input-box mono" rows="2" placeholder="Dán mã Offer từ Desktop vào đây..."></textarea>
              <button type="button" class="btn btn-sm btn-video" id="btn-create-offline-answer">Tạo mã Answer</button>
              ${
                offlineAnswerOutput
                  ? `<textarea readonly class="input-box mono" rows="2" id="output-offline-answer">${escapeHtml(offlineAnswerOutput)}</textarea>`
                  : ''
              }
            </div>`
          : ''
      }
    </div>
  `;
}

function renderImportTab(): string {
  const incomplete = videos.filter((v) => v.importState !== 'Ready');
  return `
    <div>
      <div class="eyebrow">THÊM VÀO MÁY</div>
      <h1 class="page-title">Đồng bộ &amp; Nhập video</h1>
    </div>

    ${renderDirectSyncSection()}

    <div class="eyebrow-muted">NHẬP THỦ CÔNG TỪ ỨNG DỤNG TỆP (DỰ PHÒNG)</div>
    <div class="card card-dashed">
      <div style="color:var(--video)">${ICONS.importBig}</div>
      <div style="font-size:16px;font-weight:700;">Chọn video trong Tệp</div>
      <div class="muted">MP4 H.264 + AAC chạy mượt nhất · Sao chép từng phần 4 MB vào OPFS</div>
      <button type="button" class="btn btn-video btn-full" id="btn-import-opfs">Chọn tệp để lưu offline</button>
      <button type="button" class="btn btn-full" id="btn-play-direct">Phát trực tiếp từ Tệp (không sao chép)</button>
    </div>

    ${
      importStatus.active
        ? `
          <div class="eyebrow-muted">ĐANG NHẬP</div>
          <div class="card">
            <div class="row">
              <div style="font-weight:700;font-size:14px;flex:1;word-break:break-word;">${escapeHtml(importStatus.fileName)}</div>
              <div class="mono" id="live-import-pct" style="color:var(--video);font-weight:700;">${importStatus.percent.toFixed(0)}%</div>
            </div>
            <div class="progress-track"><div class="progress-fill-video" id="live-import-bar" style="width:${importStatus.percent.toFixed(1)}%"></div></div>
            <div class="row">
              <div class="muted" id="live-import-meta">${formatBytes(importStatus.writtenBytes)} / ${formatBytes(importStatus.totalBytes)} · ${importStatus.throughputMBps.toFixed(1)} MB/s · Giữ app mở đến khi xong</div>
              <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-import">Hủy</button>
            </div>
          </div>
        `
        : ''
    }

    ${
      importStatus.warning
        ? `<div class="card" style="border-color:rgba(255,179,71,0.45);color:var(--games);font-size:13px;">${escapeHtml(importStatus.warning)}</div>`
        : ''
    }

    ${
      incomplete.length > 0
        ? `<div class="card">
             <div class="eyebrow-muted">LẦN NHẬP CHƯA HOÀN TẤT (${incomplete.length})</div>
             ${incomplete
               .map(
                 (r) => `<div class="row"><span class="muted">${escapeHtml(r.title)} (${r.importState})</span><button type="button" class="btn btn-sm btn-danger" data-del-rec="${escapeHtml(r.id)}">Dọn</button></div>`
               )
               .join('')}
           </div>`
        : ''
    }

    <div class="eyebrow-muted">TỪ LAPTOP</div>
    <div class="card" style="gap:14px;">
      <div class="step-item">
        <div class="step-num">1</div>
        <div>
          <div style="font-weight:700;font-size:14px;">Cùng mạng Wi-Fi</div>
          <div class="muted">Mở FlightOS Desktop (START_FLIGHTOS.bat) trên laptop</div>
        </div>
      </div>
      <div class="step-item">
        <div class="step-num">2</div>
        <div>
          <div style="font-weight:700;font-size:14px;">Quét mã QR</div>
          <div class="muted">Trang tải cục bộ mở trong Safari (có mã ghép đôi an toàn)</div>
        </div>
      </div>
      <div class="step-item">
        <div class="step-num">3</div>
        <div>
          <div style="font-weight:700;font-size:14px;">Lưu vào Tệp</div>
          <div class="muted">Tải video vào Tệp rồi quay lại đây bấm Chọn tệp để lưu offline</div>
        </div>
      </div>
    </div>
  `;
}

function renderOfflineReadinessTab(): string {
  const ready = getReadyVideos();
  const incompleteCount = videos.filter((v) => v.importState !== 'Ready').length;
  const totals = computeLibraryTotals();
  const p = lastProbe;

  const standaloneOk = Boolean(p?.isStandalone);
  const cacheOk = Boolean(p?.sw.cacheReady && p?.sw.controlled);
  const storageOk = Boolean(p?.opfs.available && p?.idb.ok);
  const videosOk = ready.length > 0 && verifiedOpfsCount === ready.length;
  const airplaneConfirmed = Boolean(settings.airplaneModeConfirmedAt);

  const autoAllPass = standaloneOk && cacheOk && storageOk && videosOk && incompleteCount === 0;
  let headline = 'CHƯA SẴN SÀNG';
  let headlineColor = 'var(--fail)';
  let subText = 'Hoàn tất các mục kiểm tra tự động bên dưới trước khi bay.';

  if (autoAllPass && airplaneConfirmed) {
    headline = 'SẴN SÀNG BAY';
    headlineColor = 'var(--ok)';
    subText = 'Đã kiểm tra tự động và xác nhận chế độ máy bay trên thiết bị.';
  } else if (autoAllPass) {
    headline = 'CÒN 1 BƯỚC';
    headlineColor = 'var(--games)';
    subText = 'Hãy bật Chế độ máy bay, đóng app rồi mở lại để xác nhận thực tế.';
  } else if (cacheOk && storageOk) {
    headline = 'ĐANG CHUẨN BỊ';
    headlineColor = 'var(--games)';
    subText = !standaloneOk
      ? 'Thêm FlightOS vào Màn hình chính trong Safari rồi mở từ biểu tượng.'
      : ready.length === 0
        ? 'Hãy nhập ít nhất 1 video và kiểm tra phát thử.'
        : 'Một số video chưa xác minh đọc được từ OPFS.';
  }

  const quotaBytes = p?.storage.quotaBytes ?? 0;
  const usageBytes = p?.storage.usageBytes ?? totals.totalBytes;
  const usagePct = quotaBytes > 0 ? Math.min(100, (usageBytes / quotaBytes) * 100) : 0;

  const checkRow = (ok: boolean, warn: boolean, title: string, sub: string) => `
    <div class="list-row">
      <div style="color:${ok ? 'var(--ok)' : warn ? 'var(--games)' : 'var(--fail)'}">
        ${ok ? ICONS.check : ICONS.warn}
      </div>
      <div style="flex:1;">
        <div style="font-size:14px;font-weight:600;">${title}</div>
        <div class="muted">${sub}</div>
      </div>
    </div>
  `;

  return `
    <div>
      <div class="eyebrow">KIỂM TRA TRƯỚC KHI BAY</div>
      <h1 class="page-title">Sẵn sàng offline</h1>
    </div>

    <div class="card" style="align-items:center;text-align:center;padding:20px;">
      <div class="eyebrow-muted">TRẠNG THÁI</div>
      <div class="mono" style="font-size:28px;font-weight:800;color:${headlineColor};">${headline}</div>
      <div class="muted">${subText}</div>
    </div>

    <div class="card" style="gap:0;padding:4px 16px;">
      ${checkRow(standaloneOk, !standaloneOk, standaloneOk ? 'Đã thêm vào Màn hình chính' : 'Chưa mở từ Màn hình chính', 'Tự động kiểm tra (Standalone PWA)')}
      ${checkRow(cacheOk, Boolean(p?.sw.registered), cacheOk ? `App đã lưu trong máy (${p?.sw.cachedCount}/${p?.sw.expectedCount || p?.sw.cachedCount})` : 'Bộ đệm ứng dụng chưa đầy đủ', 'Tự động kiểm tra (Service Worker + Cache Storage)')}
      ${checkRow(storageOk, false, storageOk ? `OPFS & IndexedDB sẵn sàng (${p?.opfs.preferredMode})` : 'Lỗi bộ nhớ cục bộ', 'Tự động kiểm tra')}
      ${checkRow(videosOk, ready.length === 0, `Video đọc được: ${verifiedOpfsCount}/${ready.length}`, incompleteCount > 0 ? `Cảnh báo: ${incompleteCount} lần nhập chưa hoàn tất` : 'Tự động kiểm tra OPFS')}
      ${checkRow(
        gameReadiness.total === 0 || gameReadiness.verifiedFiles === gameReadiness.total,
        gameReadiness.total > 0 && gameReadiness.runtimeVerified < gameReadiness.total,
        gameReadiness.total === 0
          ? 'Games đã cài: 0 (chưa cài game)'
          : `Games: ${gameReadiness.verifiedFiles}/${gameReadiness.total} tệp OPFS · ${gameReadiness.runtimeVerified}/${gameReadiness.total} đã chạy thử`,
        gameReadiness.total > 0
          ? `Tổng dung lượng game: ${formatBytes(gameReadiness.totalBytes)}${gameReadiness.incomplete > 0 ? ` · ${gameReadiness.incomplete} cài dở` : ''}`
          : 'Nhập .flightgame ở chế độ Games'
      )}
      <div class="list-row">
        <div style="color:${airplaneConfirmed ? 'var(--ok)' : 'var(--games)'}">${ICONS.plane}</div>
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:600;">Thử chế độ máy bay trên iPhone</div>
          <div class="muted">${airplaneConfirmed ? `Đã xác nhận lúc ${new Date(settings.airplaneModeConfirmedAt!).toLocaleTimeString()}` : 'Bắt buộc bạn tự xác nhận trên iPhone thật'}</div>
        </div>
        <button type="button" class="btn btn-sm ${airplaneConfirmed ? '' : 'btn-games'}" id="btn-confirm-airplane">
          ${airplaneConfirmed ? 'Đã xác nhận' : 'Xác nhận'}
        </button>
      </div>
    </div>

    <div class="card" style="gap:8px;">
      <div class="row">
        <span style="font-size:13px;font-weight:600;">Bộ nhớ app đang dùng</span>
        <span class="mono muted">${formatBytes(usageBytes)}${quotaBytes > 0 ? ` / ${formatBytes(quotaBytes)}` : ''}</span>
      </div>
      <div class="progress-track"><div class="progress-fill-video" style="width:${usagePct.toFixed(1)}%"></div></div>
      <div class="muted">Lưu ý: iOS không cam kết tuyệt đối bộ nhớ web không bị dọn khi máy quá đầy. Hãy giữ thêm dung lượng trống an toàn.</div>
    </div>

    <div class="row">
      <button type="button" class="btn btn-games" style="flex:1;" id="btn-verify-all">Kiểm tra lại</button>
      <button type="button" class="btn" id="btn-req-persist">Xin lưu bền vững</button>
    </div>

    <div class="card">
      <div class="row">
        <span class="eyebrow-muted">CHẨN ĐOÁN KỸ THUẬT CHI TIẾT (PHASE 0 PROBE)</span>
        <div style="display:flex;gap:8px;">
          <button type="button" class="btn btn-sm" id="btn-toggle-adv">${showAdvancedDiag ? 'Thu gọn' : 'Mở chi tiết'}</button>
          <button type="button" class="btn btn-sm" id="btn-copy-diag">Sao chép báo cáo</button>
        </div>
      </div>
      ${
        showAdvancedDiag && p
          ? `<div style="display:flex;flex-direction:column;gap:8px;">
              ${p.items
                .map(
                  (item) => `
                  <div class="row" style="padding:8px 10px;background:var(--bg);border:1px solid var(--border);border-radius:10px;align-items:flex-start;">
                    <div style="flex:1;min-width:0;">
                      <div style="font-size:12.5px;font-weight:700;">${escapeHtml(item.label)}</div>
                      <div class="muted" style="word-break:break-word;">${escapeHtml(item.value)}</div>
                      ${item.detail ? `<div class="muted" style="font-size:11px;">${escapeHtml(item.detail)}</div>` : ''}
                    </div>
                    <span class="badge ${badgeClass(item.status)}">${escapeHtml(item.status)}</span>
                  </div>
                `
                )
                .join('')}
            </div>`
          : `<div class="muted">Gồm 25 chỉ số kỹ thuật: OPFS, Worker, IndexedDB, thời gian khung hình đầu, kiểm tra tua 85%, và Service Worker.</div>`
      }
    </div>
  `;
}

function renderSettingsTab(): string {
  const toggle = (id: string, on: boolean, label: string) => `
    <button type="button" class="toggle-btn" data-toggle="${id}" data-on="${on}" aria-label="${label}: ${on ? 'bật' : 'tắt'}">
      <span class="toggle-knob"></span>
    </button>
  `;

  return `
    <div>
      <div class="eyebrow">FLIGHTOS</div>
      <h1 class="page-title">Cài đặt</h1>
    </div>

    <div class="eyebrow-muted">TRÌNH PHÁT</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Bước tua khi chạm đúp</div>
        <select id="set-seek-step" class="select-box" style="width:auto;height:36px;">
          ${[5, 10, 15, 30].map((s) => `<option value="${s}" ${settings.seekStepSec === s ? 'selected' : ''}>${s} giây</option>`).join('')}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tốc độ khi nhấn giữ</div>
        <select id="set-hold-speed" class="select-box" style="width:auto;height:36px;">
          ${[1.5, 2, 2.5, 3].map((r) => `<option value="${r}" ${settings.holdSpeedRate === r ? 'selected' : ''}>${r}x</option>`).join('')}
        </select>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Tự phát video tiếp theo</div>
        ${toggle('autoplayNext', settings.autoplayNext, 'Tự phát video tiếp theo')}
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nhớ tốc độ phát</div>
        ${toggle('rememberPlaybackRate', settings.rememberPlaybackRate, 'Nhớ tốc độ phát')}
      </div>
    </div>

    <div class="eyebrow-muted">TIẾT KIỆM PIN &amp; HIỂN THỊ</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Nền đen hoàn toàn (OLED)</div>
        ${toggle('pureBlackBg', settings.pureBlackBg, 'Nền đen hoàn toàn')}
      </div>
    </div>

    <div class="eyebrow-muted">AN TOÀN DỮ LIỆU &amp; CHUYẾN BAY</div>
    <div class="card" style="gap:0;padding:4px 16px;">
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Khóa cập nhật khi đang bay</div>
        ${toggle('lockUpdatesDuringFlight', settings.lockUpdatesDuringFlight, 'Khóa cập nhật khi đang bay')}
      </div>
      ${
        lastProbe?.sw.waitingUpdate
          ? `<div class="list-row">
               <div style="flex:1;font-weight:600;font-size:14px;color:var(--games);">Có bản cập nhật mới đang chờ</div>
               <button type="button" class="btn btn-sm btn-games" id="btn-apply-sw-update">Cập nhật thủ công</button>
             </div>`
          : ''
      }
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Đồng hồ chuyến bay</div>
        <button type="button" class="btn btn-sm" id="btn-open-flight">Mở</button>
      </div>
      <div class="list-row">
        <div style="flex:1;font-weight:600;font-size:14px;">Xóa video đã xem</div>
        <button type="button" class="btn btn-sm btn-danger" id="btn-delete-watched">Hỏi trước</button>
      </div>
    </div>
  `;
}

function renderFlightClockTab(): string {
  const fc = computeFlightStatus(flightConfig);
  const totals = computeLibraryTotals();
  const speedAdjustedWatchSec = totals.unwatchedDur / Math.max(0.25, flightViewSpeed);
  const circumference = 2 * Math.PI * 84; // ~527.8
  const dash = (fc.progressPercent / 100) * circumference;

  return `
    ${renderModeSwitch()}
    <div>
      <div class="eyebrow">ĐỒNG HỒ HÀNH TRÌNH (ƯỚC TÍNH)</div>
      <h1 class="page-title">Chuyến bay</h1>
    </div>

    <div class="ring-wrap">
      <svg role="img" aria-label="Còn ${formatHoursMinutes(fc.remainingMinutes)}" width="196" height="196" viewBox="0 0 190 190">
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--border)" stroke-width="12" />
        <circle cx="95" cy="95" r="84" fill="none" stroke="var(--games)" stroke-width="12" stroke-linecap="round"
          stroke-dasharray="${dash.toFixed(1)} ${circumference.toFixed(1)}" transform="rotate(-90 95 95)" />
      </svg>
      <div class="ring-center">
        <div class="eyebrow-muted">${fc.status === 'arrived' ? 'ĐÃ ĐẾN' : 'CÒN LẠI'}</div>
        <div class="mono" style="font-size:38px;font-weight:700;line-height:1.15;">${formatHoursMinutes(fc.remainingMinutes)}</div>
        <div class="muted">trên ${(flightConfig.durationMinutes / 60).toFixed(1)} giờ · ${fc.progressPercent.toFixed(0)}%</div>
      </div>
    </div>

    <div class="card" style="gap:6px;">
      <div class="row">
        <span class="muted">Đã bay</span>
        <span class="mono" style="font-weight:700;">${formatHoursMinutes(fc.elapsedMinutes)}</span>
      </div>
      <div class="row">
        <span class="muted">Dự kiến hạ cánh (giờ nơi đến)</span>
        <span class="mono" style="font-weight:700;color:var(--games);">${escapeHtml(fc.estimatedArrivalDest)}</span>
      </div>
      <div class="row">
        <span class="muted">Video chưa xem trong máy</span>
        <span class="mono" style="font-weight:700;color:var(--video);">${formatVietnameseDuration(totals.unwatchedDur)}</span>
      </div>
      <div class="row">
        <span class="muted">Thời lượng xem ở tốc độ
          <select id="flight-speed" class="select-box" style="width:auto;height:28px;padding:0 6px;display:inline-block;font-size:12px;">
            ${[1, 1.25, 1.5, 1.75, 2].map((r) => `<option value="${r}" ${flightViewSpeed === r ? 'selected' : ''}>${r}x</option>`).join('')}
          </select>
        </span>
        <span class="mono" style="font-weight:700;color:var(--ok);">${formatVietnameseDuration(speedAdjustedWatchSec)}</span>
      </div>
    </div>

    <div class="grid-2">
      <label class="field-label">
        <span>TỪ (SÂN BAY)</span>
        <input id="fc-from" class="input-box" value="${escapeHtml(flightConfig.fromAirport)}" maxlength="6" />
      </label>
      <label class="field-label">
        <span>ĐẾN (SÂN BAY)</span>
        <input id="fc-to" class="input-box" value="${escapeHtml(flightConfig.toAirport)}" maxlength="6" />
      </label>
      <label class="field-label" style="grid-column: span 2;">
        <span>NGÀY &amp; GIỜ CẤT CÁNH</span>
        <input id="fc-dep" type="datetime-local" class="input-box" value="${escapeHtml(flightConfig.departureIso)}" />
      </label>
      <label class="field-label">
        <span>THỜI LƯỢNG (GIỜ)</span>
        <input id="fc-dur" type="number" step="0.5" min="0.5" max="48" class="input-box" value="${(flightConfig.durationMinutes / 60).toFixed(1)}" />
      </label>
      <label class="field-label">
        <span>MÚI GIỜ ĐẾN (UTC±)</span>
        <input id="fc-tz" type="number" step="0.5" min="-12" max="14" class="input-box" value="${flightConfig.destUtcOffsetHours}" />
      </label>
    </div>

    <div class="muted">Nhập tay, tính hoàn toàn bằng đồng hồ thiết bị. Không dùng GPS, không cần mạng — đây là ước tính, không phải dữ liệu radar trực tiếp.</div>
  `;
}

function renderGamesHomeOrLibrary(): string {
  const fc = computeFlightStatus(flightConfig);
  const readyGames = games.filter((g) => g.installState === 'Ready');
  const totalGameBytes = readyGames.reduce((s, g) => s + (g.totalBytes || 0), 0);
  const totalPlaySec = readyGames.reduce((s, g) => s + (g.playtimeSec || 0), 0);
  const recentGame = readyGames.find((g) => g.lastPlayedAt);

  const q = gameSearchQuery.trim().toLowerCase();
  const filteredGames = readyGames.filter((g) => {
    if (gameFilterFavOnly && !g.favorite) return false;
    if (q) {
      const hay = `${g.manifest.name} ${g.manifest.id} ${g.manifest.genre || ''} ${g.manifest.description || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const oriLabel = (ori: string) => (ori === 'landscape' ? 'Ngang' : ori === 'portrait' ? 'Dọc' : 'Tự do');

  const boardingCard =
    gamesTab === 'home'
      ? `
        <div class="card">
          <div class="row">
            <div>
              <div class="eyebrow-muted">KHỞI HÀNH</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${escapeHtml(flightConfig.fromAirport || '---')}</div>
            </div>
            <div style="text-align:center;color:var(--games);">
              ${ICONS.plane}
              <div class="muted" style="font-size:11px;">ước tính offline</div>
            </div>
            <div style="text-align:right;">
              <div class="eyebrow-muted">ĐẾN</div>
              <div class="mono" style="font-size:28px;font-weight:800;">${escapeHtml(flightConfig.toAirport || '---')}</div>
            </div>
          </div>
          <div style="border-top:2px dashed var(--border);"></div>
          <div class="row" style="align-items:flex-end;">
            <div>
              <div class="eyebrow-muted">CÒN LẠI</div>
              <div class="mono" style="font-size:32px;font-weight:700;color:var(--games);">${formatHoursMinutes(fc.remainingMinutes)}</div>
            </div>
            <div class="muted">Đã bay ${formatHoursMinutes(fc.elapsedMinutes)}</div>
          </div>
          <div class="progress-track"><div class="progress-fill-games" style="width:${fc.progressPercent.toFixed(1)}%"></div></div>
        </div>
      `
      : '';

  const continueCard =
    gamesTab === 'home' && recentGame
      ? `
        <div class="eyebrow-muted">CHƠI GẦN ĐÂY</div>
        <div class="card" style="padding:12px;">
          <div class="row">
            <div style="flex:1;min-width:0;">
              <div style="font-weight:700;font-size:15px;">${escapeHtml(recentGame.manifest.name)}</div>
              <div class="muted">v${escapeHtml(recentGame.manifest.version)} · ${oriLabel(recentGame.manifest.orientation)} · Đã chơi ${formatVietnameseDuration(recentGame.playtimeSec)}</div>
            </div>
            <button type="button" class="btn btn-games btn-sm" data-launch-game="${escapeHtml(recentGame.id)}">Play</button>
          </div>
        </div>
      `
      : '';

  const installBox = gameInstallProgress.active
    ? `
      <div class="card">
        <div class="row">
          <strong style="font-size:13px;">${escapeHtml(gameInstallProgress.text)}</strong>
          <button type="button" class="btn btn-sm btn-danger" id="btn-cancel-game-install">Hủy</button>
        </div>
        <div class="progress-track"><div class="progress-fill-games" style="width:${gameInstallProgress.percent}%"></div></div>
      </div>
    `
    : '';

  const gamesContent =
    filteredGames.length === 0
      ? `
        <div class="card" style="align-items:center;text-align:center;padding:24px 16px;">
          <div style="color:var(--games);">${ICONS.gamepadTab}</div>
          <div style="font-size:16px;font-weight:700;">${readyGames.length === 0 ? 'Chưa có game offline nào được cài đặt' : 'Không tìm thấy game phù hợp'}</div>
          <div class="muted">
            ${
              readyGames.length === 0
                ? 'Nhập tệp <strong>.flightgame</strong>, <strong>.zip</strong> hoặc <strong>.html</strong> từ Tệp để cài đặt và chơi hoàn toàn offline trong môi trường sandbox.'
                : 'Thử xóa từ khóa tìm kiếm hoặc tắt bộ lọc yêu thích.'
            }
          </div>
          <button type="button" class="btn btn-games" id="btn-import-game-empty">Nhập game (.flightgame / .zip)</button>
        </div>
      `
      : `
        <div class="game-grid">
          ${filteredGames
            .map(
              (g) => `
              <div class="game-card">
                <div class="game-cover">
                  ${
                    g.coverDataUrl || g.iconDataUrl
                      ? `<img src="${g.coverDataUrl || g.iconDataUrl}" alt="" loading="lazy" />`
                      : ICONS.gamepadTab
                  }
                  <span class="game-ori-badge">${oriLabel(g.manifest.orientation)}</span>
                </div>
                <div style="flex:1;">
                  <div style="font-size:14px;font-weight:700;line-height:1.3;">${escapeHtml(g.manifest.name)}</div>
                  <div class="muted" style="font-size:11px;">
                    v${escapeHtml(g.manifest.version)} · ${formatBytes(g.totalBytes)}
                    ${g.manifest.genre ? ` · ${escapeHtml(g.manifest.genre)}` : ''}
                  </div>
                </div>
                <button type="button" class="btn btn-games btn-sm btn-full" data-launch-game="${escapeHtml(g.id)}">Play</button>
                <div class="row" style="gap:4px;">
                  <button type="button" class="icon-ghost" data-fav-game="${escapeHtml(g.id)}" aria-label="Yêu thích">${g.favorite ? ICONS.starFilled : ICONS.star}</button>
                  <button type="button" class="icon-ghost" data-export-save="${escapeHtml(g.id)}" title="Xuất save" style="font-size:11px;">Save↓</button>
                  <button type="button" class="icon-ghost" data-import-save="${escapeHtml(g.id)}" title="Nhập save" style="font-size:11px;">Save↑</button>
                  <button type="button" class="icon-ghost" data-uninstall-game="${escapeHtml(g.id)}" title="Gỡ cài đặt" style="font-size:11px;color:var(--fail);">Gỡ</button>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      `;

  return `
    ${renderModeSwitch()}
    ${boardingCard}
    ${continueCard}

    <div class="row">
      <div>
        <div class="eyebrow">THƯ VIỆN OFFLINE</div>
        <h1 class="page-title">${gamesTab === 'home' ? 'Game của bạn' : 'Thư viện Games'}</h1>
      </div>
      <button type="button" class="btn btn-games btn-sm" id="btn-import-game">+ Nhập game</button>
    </div>

    ${
      readyGames.length > 0
        ? `<div class="card" style="padding:10px 14px;gap:4px;">
             <div class="row">
               <span class="muted">Đã cài: <strong style="color:var(--text)">${readyGames.length} game</strong> · Tổng chơi: ${formatVietnameseDuration(totalPlaySec)}</span>
               <span class="mono muted">${formatBytes(totalGameBytes)}</span>
             </div>
           </div>
           <div class="search-bar">
             <div class="search-wrap">
               ${ICONS.search}
               <input type="search" id="game-search" class="input-box" placeholder="Tìm game..." value="${escapeHtml(gameSearchQuery)}" />
             </div>
             <button type="button" class="chip ${gameFilterFavOnly ? 'active-video' : ''}" id="btn-game-fav-filter">Yêu thích</button>
           </div>`
        : ''
    }

    ${installBox}
    ${gamesContent}
  `;
}

function renderProfileTab(): string {
  const totals = computeLibraryTotals();
  return `
    ${renderModeSwitch()}
    <div>
      <div class="eyebrow">HỒ SƠ CÁ NHÂN</div>
      <h1 class="page-title">Tổng quan offline</h1>
    </div>
    <div class="card">
      <div class="row"><span class="muted">Video sẵn sàng offline</span><strong class="mono">${totals.count}</strong></div>
      <div class="row"><span class="muted">Tổng thời lượng video</span><strong class="mono">${formatVietnameseDuration(totals.totalDur)}</strong></div>
      <div class="row"><span class="muted">Thời lượng chưa xem</span><strong class="mono" style="color:var(--video);">${formatVietnameseDuration(totals.unwatchedDur)}</strong></div>
      <div class="row"><span class="muted">Dung lượng video đã nhập</span><strong class="mono">${formatBytes(totals.totalBytes)}</strong></div>
    </div>
    <button type="button" class="btn btn-video btn-full" id="btn-go-offline-check">Mở trung tâm Sẵn sàng offline</button>
  `;
}

function renderBottomNav(): string {
  if (appMode === 'video') {
    const tabs: [VideoTab, string, string][] = [
      ['library', ICONS.videoTab, 'Video'],
      ['import', ICONS.importTab, 'Nhập'],
      ['offline', ICONS.check, 'Offline'],
      ['settings', ICONS.settings, 'Cài đặt'],
    ];
    return `
      <nav class="bottom-nav" aria-label="Điều hướng Video">
        <div class="bottom-nav-inner">
          ${tabs
            .map(
              ([id, icon, label]) =>
                `<button type="button" class="nav-tab ${videoTab === id ? 'active-video' : ''}" data-vtab="${id}">${icon}<span>${label}</span></button>`
            )
            .join('')}
        </div>
      </nav>
    `;
  }

  const gTabs: [GamesTab, string, string][] = [
    ['home', ICONS.home, 'Trang chủ'],
    ['games', ICONS.gamepadTab, 'Games'],
    ['flight', ICONS.plane, 'Chuyến bay'],
    ['profile', ICONS.user, 'Hồ sơ'],
  ];
  return `
    <nav class="bottom-nav" aria-label="Điều hướng Games">
      <div class="bottom-nav-inner">
        ${gTabs
          .map(
            ([id, icon, label]) =>
              `<button type="button" class="nav-tab ${gamesTab === id ? 'active-games' : ''}" data-gtab="${id}">${icon}<span>${label}</span></button>`
          )
          .join('')}
      </div>
    </nav>
  `;
}

function renderApp(): void {
  const root = document.getElementById('main-content');
  const nav = document.getElementById('nav-mount');
  if (!root || !nav) return;

  const syncBar = renderDirectSyncStatusBar();
  if (appMode === 'video') {
    if (videoTab === 'library') root.innerHTML = syncBar + renderVideoLibrary();
    else if (videoTab === 'import') root.innerHTML = syncBar + renderImportTab();
    else if (videoTab === 'offline') root.innerHTML = syncBar + renderOfflineReadinessTab();
    else root.innerHTML = syncBar + renderSettingsTab();
  } else {
    if (gamesTab === 'flight') root.innerHTML = syncBar + renderFlightClockTab();
    else if (gamesTab === 'profile') root.innerHTML = syncBar + renderProfileTab();
    else root.innerHTML = syncBar + renderGamesHomeOrLibrary();
  }

  nav.innerHTML = renderBottomNav();
  bindScreenEvents();
}

function bindScreenEvents(): void {
  // Mode switcher
  document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appMode = btn.dataset.mode as AppMode;
      renderApp();
    });
  });

  // Direct Sync top pill & controls
  document.getElementById('btn-sync-pill')?.addEventListener('click', () => {
    appMode = 'video';
    videoTab = 'import';
    renderApp();
  });
  document.getElementById('btn-sync-cancel')?.addEventListener('click', () => {
    void directSync.cancelActiveTransfer(true);
  });
  document.getElementById('btn-sync-disconnect')?.addEventListener('click', () => {
    directSync.disconnect();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-sync-reconnect]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = directSync.pairedDesktops.find((d) => d.deviceId === btn.dataset.syncReconnect);
      if (target) void directSync.connectToDesktop(target, false);
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-sync-forget]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.syncForget!;
      if (!confirm('Quên Desktop này và xóa khóa ghép đôi khỏi thiết bị?')) return;
      await directSync.forgetDesktop(id);
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-clear-cp]').forEach((btn) => {
    btn.addEventListener('click', () => {
      void directSync.clearCheckpoint(btn.dataset.clearCp!);
    });
  });
  document.getElementById('btn-pair-short-code')?.addEventListener('click', async () => {
    const inp = document.getElementById('input-pair-code') as HTMLInputElement | null;
    const code = inp?.value.trim() || '';
    if (!code) return;
    try {
      showSyncToast('Đang tìm phiên ghép đôi từ Desktop...');
      const bundle = await directSync.pairWithShortCode(code);
      if (confirm(`Xác nhận ghép đôi với "${bundle.desktopName}" (LAN ${bundle.lanIp})?`)) {
        await directSync.approveAndSavePairing(bundle);
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    }
  });
  document.getElementById('btn-pair-manual')?.addEventListener('click', async () => {
    const ta = document.getElementById('input-pair-manual') as HTMLTextAreaElement | null;
    const raw = ta?.value.trim() || '';
    const bundle = directSync.parseManualPairPayload(raw);
    if (!bundle) {
      alert('Chuỗi ghép đôi không hợp lệ.');
      return;
    }
    if (confirm(`Xác nhận ghép đôi với "${bundle.desktopName}"?`)) {
      await directSync.approveAndSavePairing(bundle);
    }
  });
  document.getElementById('chk-wake-lock')?.addEventListener('change', (e) => {
    directSync.wakeLockEnabled = (e.target as HTMLInputElement).checked;
  });
  document.getElementById('btn-toggle-sync-diag')?.addEventListener('click', () => {
    showSyncDiag = !showSyncDiag;
    renderApp();
  });
  document.getElementById('btn-toggle-offline-sdp')?.addEventListener('click', () => {
    showOfflineSdp = !showOfflineSdp;
    renderApp();
  });
  document.getElementById('btn-create-offline-answer')?.addEventListener('click', async () => {
    const ta = document.getElementById('input-offline-offer') as HTMLTextAreaElement | null;
    const offerStr = ta?.value.trim() || '';
    const desktop = directSync.pairedDesktops[0];
    if (!offerStr || !desktop) return;
    try {
      offlineAnswerOutput = await directSync.createOfflineAnswer(desktop, offerStr);
      renderApp();
    } catch (err) {
      alert(`Lỗi tạo Offline Answer: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  // Bottom tabs
  document.querySelectorAll<HTMLButtonElement>('[data-vtab]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      videoTab = btn.dataset.vtab as VideoTab;
      if (videoTab === 'offline') {
        await verifyOpfsReadability();
        lastProbe = await runDiagnosticsProbe(metrics);
      }
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-gtab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      gamesTab = btn.dataset.gtab as GamesTab;
      renderApp();
    });
  });

  // Library events
  document.getElementById('btn-go-import')?.addEventListener('click', () => {
    videoTab = 'import';
    renderApp();
  });
  document.getElementById('btn-toggle-multi')?.addEventListener('click', () => {
    multiSelectMode = !multiSelectMode;
    selectedIds.clear();
    renderApp();
  });
  document.getElementById('lib-search')?.addEventListener('input', (e) => {
    searchQuery = (e.target as HTMLInputElement).value;
    renderApp();
  });
  document.getElementById('lib-sort')?.addEventListener('change', (e) => {
    librarySort = (e.target as HTMLSelectElement).value as LibrarySort;
    renderApp();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      libraryFilter = btn.dataset.filter as LibraryFilter;
      renderApp();
    });
  });
  document.querySelectorAll<HTMLElement>('[data-play-id]').forEach((el) => {
    el.addEventListener('click', () => {
      const rec = videos.find((v) => v.id === el.dataset.playId);
      if (rec) void playVideoRecord(rec);
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-fav-id]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const rec = videos.find((v) => v.id === btn.dataset.favId);
      if (!rec) return;
      await updatePlaybackProgress(rec.id, { favorite: !rec.favorite });
      videos = await listVideoRecords();
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-edit-id]').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      e.stopPropagation();
      const rec = videos.find((v) => v.id === btn.dataset.editId);
      if (!rec) return;
      const newTitle = prompt('Tên hiển thị của video:', rec.title);
      if (newTitle === null) return;
      const newPlaylist = prompt('Danh sách phát (để trống nếu không):', rec.playlist || '') ?? '';
      const newChannel = prompt('Kênh / Nguồn (để trống nếu không):', rec.channel || '') ?? '';
      await updatePlaybackProgress(rec.id, {
        title: newTitle.trim() || rec.title,
        playlist: newPlaylist.trim() || undefined,
        channel: newChannel.trim() || undefined,
      });
      videos = await listVideoRecords();
      renderApp();
    });
  });
  document.querySelectorAll<HTMLInputElement>('.multi-chk').forEach((chk) => {
    chk.addEventListener('change', () => {
      const id = chk.dataset.id!;
      if (chk.checked) selectedIds.add(id);
      else selectedIds.delete(id);
      renderApp();
    });
  });
  document.getElementById('btn-bulk-playlist')?.addEventListener('click', async () => {
    if (selectedIds.size === 0) return;
    const name = prompt('Nhập tên danh sách phát cho các video đã chọn:');
    if (name === null) return;
    for (const id of selectedIds) {
      await updatePlaybackProgress(id, { playlist: name.trim() || undefined });
    }
    videos = await listVideoRecords();
    multiSelectMode = false;
    selectedIds.clear();
    renderApp();
  });
  document.getElementById('btn-bulk-delete')?.addEventListener('click', async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Xóa ${selectedIds.size} video khỏi bộ nhớ FlightOS? (Tệp gốc trong Tệp không bị ảnh hưởng.)`)) {
      return;
    }
    for (const id of selectedIds) {
      const rec = videos.find((v) => v.id === id);
      if (rec?.opfsPath) await deleteOPFSFile(rec.opfsPath);
      await deleteVideoRecord(id);
    }
    videos = await listVideoRecords();
    multiSelectMode = false;
    selectedIds.clear();
    renderApp();
  });

  // Import tab events
  const inputOpfs = document.getElementById('file-input-opfs') as HTMLInputElement;
  const inputDirect = document.getElementById('file-input-direct') as HTMLInputElement;
  document.getElementById('btn-import-opfs')?.addEventListener('click', () => {
    inputOpfs.value = '';
    inputOpfs.click();
  });
  document.getElementById('btn-play-direct')?.addEventListener('click', () => {
    inputDirect.value = '';
    inputDirect.click();
  });
  document.getElementById('btn-cancel-import')?.addEventListener('click', () => {
    currentImportAbort?.abort();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-del-rec]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.delRec!;
      const rec = videos.find((v) => v.id === id);
      if (rec?.opfsPath) await deleteOPFSFile(rec.opfsPath);
      await deleteVideoRecord(id);
      videos = await listVideoRecords();
      renderApp();
    });
  });

  // Offline Readiness events
  document.getElementById('btn-verify-all')?.addEventListener('click', async () => {
    await verifyOpfsReadability();
    gameReadiness = await verifyInstalledGames();
    lastProbe = await runDiagnosticsProbe(metrics);
    renderApp();
  });
  document.getElementById('btn-req-persist')?.addEventListener('click', async () => {
    const res = await requestPersistentStorage();
    alert(
      res.supported
        ? res.granted
          ? 'Trình duyệt ĐÃ CẤP quyền lưu trữ bền vững.'
          : 'Trình duyệt CHƯA CẤP quyền lưu trữ bền vững.'
        : 'Trình duyệt không hỗ trợ API lưu trữ bền vững.'
    );
    lastProbe = await runDiagnosticsProbe(metrics);
    renderApp();
  });
  document.getElementById('btn-confirm-airplane')?.addEventListener('click', async () => {
    const next = settings.airplaneModeConfirmedAt ? null : Date.now();
    await saveSettings({ airplaneModeConfirmedAt: next });
    renderApp();
  });
  document.getElementById('btn-toggle-adv')?.addEventListener('click', () => {
    showAdvancedDiag = !showAdvancedDiag;
    renderApp();
  });
  document.getElementById('btn-copy-diag')?.addEventListener('click', async () => {
    if (!lastProbe) lastProbe = await runDiagnosticsProbe(metrics);
    const text = JSON.stringify(
      {
        version: '0.2.0',
        checkedAt: new Date().toISOString(),
        standalone: lastProbe.isStandalone,
        verifiedVideos: `${verifiedOpfsCount}/${getReadyVideos().length}`,
        items: lastProbe.items.map((i) => ({ id: i.id, status: i.status, value: i.value })),
      },
      null,
      2
    );
    try {
      await navigator.clipboard.writeText(text);
      alert('Đã sao chép báo cáo chẩn đoán vào bộ nhớ tạm.');
    } catch {
      prompt('Sao chép báo cáo:', text);
    }
  });

  // Settings events
  document.getElementById('set-seek-step')?.addEventListener('change', async (e) => {
    await saveSettings({ seekStepSec: Number((e.target as HTMLSelectElement).value) || 10 });
  });
  document.getElementById('set-hold-speed')?.addEventListener('change', async (e) => {
    await saveSettings({ holdSpeedRate: Number((e.target as HTMLSelectElement).value) || 2 });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-toggle]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const key = btn.dataset.toggle as keyof AppSettings;
      const cur = Boolean(settings[key]);
      await saveSettings({ [key]: !cur } as Partial<AppSettings>);
      renderApp();
    });
  });
  document.getElementById('btn-apply-sw-update')?.addEventListener('click', async () => {
    if (settings.lockUpdatesDuringFlight) {
      if (!confirm('Đang bật "Khóa cập nhật khi đang bay". Bạn vẫn muốn áp dụng bản cập nhật mới?')) {
        return;
      }
    }
    if (await applyWaitingUpdate()) {
      window.location.reload();
    }
  });
  document.getElementById('btn-open-flight')?.addEventListener('click', () => {
    appMode = 'games';
    gamesTab = 'flight';
    renderApp();
  });
  document.getElementById('btn-delete-watched')?.addEventListener('click', async () => {
    const watched = getReadyVideos().filter((v) => v.watched);
    if (watched.length === 0) {
      alert('Không có video nào đã xem xong.');
      return;
    }
    if (!confirm(`Xóa ${watched.length} video đã xem khỏi bộ nhớ FlightOS?`)) return;
    for (const v of watched) {
      if (v.opfsPath) await deleteOPFSFile(v.opfsPath);
      await deleteVideoRecord(v.id);
    }
    videos = await listVideoRecords();
    renderApp();
  });

  // Flight Clock events
  const bindFlightInput = (id: string, handler: (val: string) => Partial<FlightConfig>) => {
    document.getElementById(id)?.addEventListener('change', async (e) => {
      await saveFlightConfig(handler((e.target as HTMLInputElement).value));
      renderApp();
    });
  };
  bindFlightInput('fc-from', (v) => ({ fromAirport: v.trim().toUpperCase() || 'SGN' }));
  bindFlightInput('fc-to', (v) => ({ toAirport: v.trim().toUpperCase() || 'JFK' }));
  bindFlightInput('fc-dep', (v) => ({ departureIso: v }));
  bindFlightInput('fc-dur', (v) => ({ durationMinutes: Math.max(30, Math.round(Number(v) * 60)) }));
  bindFlightInput('fc-tz', (v) => ({ destUtcOffsetHours: Number(v) || 0 }));
  document.getElementById('flight-speed')?.addEventListener('change', (e) => {
    flightViewSpeed = Number((e.target as HTMLSelectElement).value) || 1;
    renderApp();
  });

  // Games Library & Save management events
  const triggerGamePicker = () => {
    const inp = document.getElementById('file-input-game') as HTMLInputElement;
    inp.value = '';
    inp.click();
  };
  document.getElementById('btn-import-game')?.addEventListener('click', triggerGamePicker);
  document.getElementById('btn-import-game-empty')?.addEventListener('click', triggerGamePicker);
  document.getElementById('btn-cancel-game-install')?.addEventListener('click', () => {
    currentGameInstallAbort?.abort();
  });
  document.getElementById('game-search')?.addEventListener('input', (e) => {
    gameSearchQuery = (e.target as HTMLInputElement).value;
    renderApp();
  });
  document.getElementById('btn-game-fav-filter')?.addEventListener('click', () => {
    gameFilterFavOnly = !gameFilterFavOnly;
    renderApp();
  });
  document.querySelectorAll<HTMLButtonElement>('[data-launch-game]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const g = games.find((x) => x.id === btn.dataset.launchGame);
      if (g) gameRuntime.launch(g);
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-fav-game]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const g = games.find((x) => x.id === btn.dataset.favGame);
      if (!g) return;
      await saveGameRecord({ ...g, favorite: !g.favorite });
      games = await listGameRecords();
      renderApp();
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-export-save]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const gid = btn.dataset.exportSave!;
      const saves = await listGameSaves(gid);
      if (saves.length === 0) {
        alert('Game này chưa có dữ liệu save nào.');
        return;
      }
      const blob = new Blob(
        [JSON.stringify({ gameId: gid, exportedAt: Date.now(), saves }, null, 2)],
        { type: 'application/json' }
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${gid}-saves.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-import-save]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const gid = btn.dataset.importSave!;
      const inp = document.getElementById('file-input-save') as HTMLInputElement;
      inp.dataset.targetGameId = gid;
      inp.value = '';
      inp.click();
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-uninstall-game]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const g = games.find((x) => x.id === btn.dataset.uninstallGame);
      if (!g) return;
      if (!confirm(`Gỡ cài đặt "${g.manifest.name}" khỏi FlightOS?`)) return;
      const keepSaves = confirm('Bạn có muốn GIỮ LẠI dữ liệu save của game này không?\n(OK = Giữ save, Cancel = Xóa luôn save)');
      await uninstallGame(g.id, keepSaves);
      games = await listGameRecords();
      gameReadiness = await verifyInstalledGames();
      renderApp();
    });
  });

  // Profile shortcuts
  document.getElementById('btn-go-offline-check')?.addEventListener('click', async () => {
    appMode = 'video';
    videoTab = 'offline';
    await verifyOpfsReadability();
    gameReadiness = await verifyInstalledGames();
    lastProbe = await runDiagnosticsProbe(metrics);
    renderApp();
  });
}

async function bootstrap(): Promise<void> {
  const app = document.getElementById('app')!;
  app.innerHTML = `
    <div class="app-frame">
      <main id="main-content" class="app-content"></main>
      <div id="nav-mount"></div>
    </div>
    <div id="player-mount"></div>
    <div id="game-runtime-mount"></div>
    <input type="file" id="file-input-opfs" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />
    <input type="file" id="file-input-direct" class="hidden" accept="video/*,.mp4,.m4v,.mov,.mkv,.webm" />
    <input type="file" id="file-input-game" class="hidden" accept=".flightgame,.zip,.html,.htm" />
    <input type="file" id="file-input-save" class="hidden" accept=".json,application/json" />
  `;

  // Load persisted settings & flight config (non-destructive)
  const savedSettings = await getKV<Partial<AppSettings>>('flightos_settings');
  if (savedSettings) settings = { ...DEFAULT_SETTINGS, ...savedSettings };
  applyTheme();

  const savedFlight = await getKV<FlightConfig>('flightos_flight_config');
  if (savedFlight) flightConfig = savedFlight;

  player = new FlightVideoPlayer(document.getElementById('player-mount')!, settings, {
    onProgressSave: (videoId, patch) => {
      void updatePlaybackProgress(videoId, patch).then(async () => {
        videos = await listVideoRecords();
        if (!player.isOpen()) renderApp();
      });
    },
    onMetricsUpdate: (patch) => {
      Object.assign(metrics, patch);
    },
    onClose: () => {
      void listVideoRecords().then((list) => {
        videos = list;
        renderApp();
      });
    },
    onRequestNext: (currentId) => {
      const list = getFilteredVideos();
      const idx = list.findIndex((v) => v.id === currentId);
      if (idx >= 0 && idx + 1 < list.length) {
        void playVideoRecord(list[idx + 1]);
      }
    },
    onRequestPrev: (currentId) => {
      const list = getFilteredVideos();
      const idx = list.findIndex((v) => v.id === currentId);
      if (idx > 0) {
        void playVideoRecord(list[idx - 1]);
      }
    },
  });

  gameRuntime = new FlightGameRuntime(document.getElementById('game-runtime-mount')!, {
    onExit: async () => {
      games = await listGameRecords();
      gameReadiness = await verifyInstalledGames();
      renderApp();
    },
  });

  // Global file pickers
  const inputOpfs = document.getElementById('file-input-opfs') as HTMLInputElement;
  const inputDirect = document.getElementById('file-input-direct') as HTMLInputElement;
  const inputGame = document.getElementById('file-input-game') as HTMLInputElement;
  const inputSave = document.getElementById('file-input-save') as HTMLInputElement;
  inputOpfs.addEventListener('change', () => {
    const f = inputOpfs.files?.[0];
    if (f) void handleOpfsImport(f);
  });
  inputDirect.addEventListener('change', () => {
    const f = inputDirect.files?.[0];
    if (f) handleDirectPlay(f);
  });
  inputGame.addEventListener('change', async () => {
    const f = inputGame.files?.[0];
    if (!f) return;
    currentGameInstallAbort = new AbortController();
    gameInstallProgress = { active: true, text: `Đang cài ${f.name}...`, percent: 5 };
    renderApp();
    try {
      await installGamePackage(
        f,
        (p) => {
          gameInstallProgress = {
            active: true,
            text: `${p.phase === 'extracting' ? 'Giải nén' : p.phase === 'verifying' ? 'Xác minh' : 'Kiểm tra'}: ${p.currentFile}`,
            percent: p.percent,
          };
          renderApp();
        },
        async (existing, incoming) =>
          confirm(
            `Game "${existing.manifest.name}" (v${existing.manifest.version}) đã được cài.\nCập nhật sang "${incoming.name}" (v${incoming.version})?\n(Dữ liệu save của bạn sẽ được giữ nguyên.)`
          ),
        currentGameInstallAbort.signal
      );
      gameInstallProgress.active = false;
      games = await listGameRecords();
      gameReadiness = await verifyInstalledGames();
      renderApp();
    } catch (err) {
      gameInstallProgress.active = false;
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        alert(`Cài đặt game thất bại:\n${err instanceof Error ? err.message : String(err)}`);
      }
      renderApp();
    } finally {
      currentGameInstallAbort = null;
    }
  });
  inputSave.addEventListener('change', async () => {
    const f = inputSave.files?.[0];
    const targetId = inputSave.dataset.targetGameId;
    if (!f || !targetId) return;
    try {
      const parsed = JSON.parse(await f.text()) as { gameId?: string; saves?: Array<{ slot: string; saveVersion?: number; savedAt?: number; data: unknown }> };
      if (parsed.gameId && parsed.gameId !== targetId) {
        if (!confirm(`Tệp save này thuộc game "${parsed.gameId}", khác với "${targetId}". Vẫn nhập?`)) return;
      }
      for (const s of parsed.saves || []) {
        const serialized = JSON.stringify(s.data ?? null);
        await putGameSave({
          key: `${targetId}::${s.slot}`,
          gameId: targetId,
          slot: s.slot,
          saveVersion: s.saveVersion || 1,
          savedAt: s.savedAt || Date.now(),
          sizeBytes: serialized.length,
          data: s.data ?? null,
        });
      }
      alert(`Đã nhập ${(parsed.saves || []).length} ô save thành công.`);
    } catch (err) {
      alert(`Lỗi nhập tệp save: ${err instanceof Error ? err.message : String(err)}`);
    }
  });

  await registerServiceWorker();

  videos = await listVideoRecords();
  games = await listGameRecords();
  const validPaths = new Set(
    videos.filter((r) => r.importState === 'Ready' && r.opfsPath).map((r) => r.opfsPath as string)
  );
  await cleanupOrphanOPFSFiles(validPaths);
  await verifyOpfsReadability();
  gameReadiness = await verifyInstalledGames();
  lastProbe = await runDiagnosticsProbe(metrics);

  directSync = new DirectSyncClient({
    onStateChange: () => {
      if (!player.isOpen()) renderApp();
    },
    onLibraryUpdated: async () => {
      videos = await listVideoRecords();
      games = await listGameRecords();
      await verifyOpfsReadability();
      gameReadiness = await verifyInstalledGames();
      if (!player.isOpen()) renderApp();
    },
    onConfirmAction: async (msg) => confirm(msg),
    onToast: (msg) => showSyncToast(msg),
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (window as any).__flightosSync = directSync;

  const pendingPair = await directSync.init();
  renderApp();

  if (pendingPair) {
    appMode = 'video';
    videoTab = 'import';
    renderApp();
    if (confirm(`Ghép đôi FlightOS với "${pendingPair.desktopName}" (LAN ${pendingPair.lanIp || 'local'})?`)) {
      void directSync.approveAndSavePairing(pendingPair);
    }
  }

  // Refresh Flight Clock every 30s when viewing flight tab
  if (flightTickTimer) clearInterval(flightTickTimer);
  flightTickTimer = setInterval(() => {
    if (appMode === 'games' && (gamesTab === 'flight' || gamesTab === 'home') && !player.isOpen()) {
      renderApp();
    }
  }, 30_000);
}

void bootstrap();
