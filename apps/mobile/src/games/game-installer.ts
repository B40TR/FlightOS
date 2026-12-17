import {
  deleteAllGameSaves,
  deleteGameRecord,
  getGameRecord,
  listGameRecords,
  saveGameRecord,
} from '../storage/db';
import type { GameManifest, InstalledGameRecord } from '../types';
import {
  extractZipEntryBytes,
  isSafeRelativePath,
  parseZipCentralDirectory,
} from './zip-reader';

const GAMES_ROOT_DIR = 'flightos-games';
const GAME_ID_RE = /^[a-z0-9][a-z0-9-]{1,47}$/;
const SEMVER_RE = /^[0-9]+\.[0-9]+\.[0-9]+(-[a-zA-Z0-9.-]+)?$/;
const VALID_ORIENTATIONS = new Set(['portrait', 'landscape', 'any']);

export interface GameInstallProgress {
  phase: 'validating' | 'extracting' | 'verifying';
  currentFile: string;
  extractedFiles: number;
  totalFiles: number;
  percent: number;
}

export function validateGameManifest(raw: unknown, fileSet: Set<string>): GameManifest {
  if (!raw || typeof raw !== 'object') {
    throw new Error('game.json phải là đối tượng JSON hợp lệ.');
  }
  const m = raw as Record<string, unknown>;
  if (m.schemaVersion !== 1) {
    throw new Error(`schemaVersion không được hỗ trợ: ${String(m.schemaVersion)} (cần 1).`);
  }
  if (typeof m.id !== 'string' || !GAME_ID_RE.test(m.id)) {
    throw new Error(`Game id không hợp lệ: "${String(m.id)}".`);
  }
  if (typeof m.name !== 'string' || !m.name.trim()) {
    throw new Error('Thiếu tên game (name) trong game.json.');
  }
  if (typeof m.version !== 'string' || !SEMVER_RE.test(m.version)) {
    throw new Error(`Phiên bản game không hợp lệ: "${String(m.version)}".`);
  }
  if (typeof m.entry !== 'string' || !isSafeRelativePath(m.entry) || !fileSet.has(m.entry)) {
    throw new Error(`Tệp khởi chạy entry "${String(m.entry)}" không tồn tại trong gói.`);
  }
  if (typeof m.orientation !== 'string' || !VALID_ORIENTATIONS.has(m.orientation)) {
    throw new Error(`orientation không hợp lệ: "${String(m.orientation)}".`);
  }
  if (m.offline !== true) {
    throw new Error('game.json phải khai báo "offline": true.');
  }
  if (m.sdkVersion !== 1) {
    throw new Error(`sdkVersion không được hỗ trợ: ${String(m.sdkVersion)}.`);
  }
  if (typeof m.saveVersion !== 'number' || m.saveVersion < 1) {
    throw new Error('saveVersion phải là số nguyên >= 1.');
  }

  return m as unknown as GameManifest;
}

function slugifyId(name: string): string {
  const s = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return (s.length >= 2 ? s : `game-${Date.now().toString(36)}`).slice(0, 48);
}

async function writeOpfsRelativeFile(
  baseDir: FileSystemDirectoryHandle,
  relPath: string,
  bytes: Uint8Array
): Promise<void> {
  const parts = relPath.split('/');
  let dir = baseDir;
  for (let i = 0; i < parts.length - 1; i++) {
    dir = await dir.getDirectoryHandle(parts[i], { create: true });
  }
  const fh = await dir.getFileHandle(parts[parts.length - 1], { create: true });
  if (typeof fh.createWritable === 'function') {
    const writable = await fh.createWritable();
    await writable.write(bytes as unknown as BufferSource);
    await writable.close();
  } else {
    // Fallback via dedicated worker if createWritable is unavailable on older WebKit
    await writeBytesViaWorker(baseDir, relPath, bytes);
  }
}

async function writeBytesViaWorker(
  _baseDir: FileSystemDirectoryHandle,
  _relPath: string,
  _bytes: Uint8Array
): Promise<void> {
  throw new Error('OPFS createWritable is unavailable in this browser context.');
}

async function writeOpfsGameFileViaWorker(
  gameId: string,
  installDir: string,
  relPath: string,
  bytes: Uint8Array
): Promise<void> {
  // For small/medium game files, try main-thread createWritable first, else worker sync handle
  const root = await navigator.storage.getDirectory();
  const gamesDir = await root.getDirectoryHandle(GAMES_ROOT_DIR, { create: true });
  const gameDir = await gamesDir.getDirectoryHandle(gameId, { create: true });
  const verDir = await gameDir.getDirectoryHandle(installDir, { create: true });

  const parts = relPath.split('/');
  let cur = verDir;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = await cur.getDirectoryHandle(parts[i], { create: true });
  }
  const fh = await cur.getFileHandle(parts[parts.length - 1], { create: true });
  if (typeof fh.createWritable === 'function') {
    const w = await fh.createWritable();
    await w.write(bytes as unknown as BufferSource);
    await w.close();
    return;
  }

  // Worker fallback using createSyncAccessHandle for iOS WebKit
  await new Promise<void>((resolve, reject) => {
    const worker = new Worker(new URL('./game-opfs-worker.ts', import.meta.url), {
      type: 'module',
    });
    worker.onmessage = (ev) => {
      worker.terminate();
      if (ev.data?.ok) resolve();
      else reject(new Error(ev.data?.error || 'Game OPFS worker write failed'));
    };
    worker.onerror = (err) => {
      worker.terminate();
      reject(new Error(err.message || 'Game OPFS worker crashed'));
    };
    worker.postMessage({ gameId, installDir, relPath, bytes }, [bytes.buffer]);
  });
}

function bytesToDataUrl(bytes: Uint8Array, mime: string): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

function guessImageMime(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return 'image/png';
}

export async function installGamePackage(
  file: File,
  onProgress: (p: GameInstallProgress) => void,
  confirmOverwrite: (existing: InstalledGameRecord, incoming: GameManifest) => Promise<boolean>,
  signal?: AbortSignal
): Promise<InstalledGameRecord> {
  const lower = file.name.toLowerCase();
  const isHtml = lower.endsWith('.html') || lower.endsWith('.htm');
  const isArchive = lower.endsWith('.flightgame') || lower.endsWith('.zip');
  if (!isHtml && !isArchive) {
    throw new Error('Chỉ hỗ trợ cài đặt tệp .flightgame, .zip, hoặc .html.');
  }

  onProgress({ phase: 'validating', currentFile: file.name, extractedFiles: 0, totalFiles: 1, percent: 5 });

  let manifest: GameManifest;
  let totalFiles = 1;
  let totalBytes = file.size;
  let entriesToExtract: Array<{ name: string; load: () => Promise<Uint8Array> }> = [];

  if (isHtml) {
    const baseName = file.name.replace(/\.(html|htm)$/i, '');
    manifest = {
      schemaVersion: 1,
      id: slugifyId(baseName),
      name: baseName,
      version: '1.0.0',
      description: 'Standalone HTML5 game.',
      entry: 'index.html',
      orientation: 'any',
      engine: 'html',
      offline: true,
      sdkVersion: 1,
      saveVersion: 1,
      recommendedFPS: 30,
    };
    const manifestBytes = new TextEncoder().encode(JSON.stringify(manifest, null, 2));
    entriesToExtract = [
      { name: 'game.json', load: async () => manifestBytes },
      { name: 'index.html', load: async () => new Uint8Array(await file.arrayBuffer()) },
    ];
    totalFiles = 2;
  } else {
    const parsed = await parseZipCentralDirectory(file);
    const fileSet = new Set(parsed.entries.map((e) => e.name));
    const manifestEntry = parsed.entries.find((e) => e.name === 'game.json');

    if (manifestEntry) {
      const mBytes = await extractZipEntryBytes(file, manifestEntry);
      const mJson = JSON.parse(new TextDecoder('utf-8').decode(mBytes));
      manifest = validateGameManifest(mJson, fileSet);
    } else if (fileSet.has('index.html')) {
      const baseName = file.name.replace(/\.(flightgame|zip)$/i, '');
      manifest = {
        schemaVersion: 1,
        id: slugifyId(baseName),
        name: baseName,
        version: '1.0.0',
        description: 'Offline HTML5 game.',
        entry: 'index.html',
        orientation: 'any',
        engine: 'html',
        offline: true,
        sdkVersion: 1,
        saveVersion: 1,
        recommendedFPS: 30,
      };
    } else {
      throw new Error('Gói game thiếu game.json và không có index.html ở thư mục gốc.');
    }

    totalFiles = parsed.entries.length;
    totalBytes = parsed.totalUncompressedBytes;
    entriesToExtract = parsed.entries.map((entry) => ({
      name: entry.name,
      load: () => extractZipEntryBytes(file, entry),
    }));
  }

  // Check if updating an existing game ID
  const existing = await getGameRecord(manifest.id);
  if (existing) {
    const ok = await confirmOverwrite(existing, manifest);
    if (!ok) {
      throw new DOMException('User cancelled update', 'AbortError');
    }
  }

  // Atomic staged install into versioned directory so previous version stays intact until verified
  const installDir = `v_${Date.now().toString(36)}`;
  let iconDataUrl = existing?.iconDataUrl;
  let coverDataUrl = existing?.coverDataUrl;

  try {
    for (let i = 0; i < entriesToExtract.length; i++) {
      if (signal?.aborted) {
        throw new DOMException('Install cancelled', 'AbortError');
      }
      const item = entriesToExtract[i];
      onProgress({
        phase: 'extracting',
        currentFile: item.name,
        extractedFiles: i,
        totalFiles,
        percent: Math.round(((i + 1) / totalFiles) * 90),
      });

      const bytes = await item.load();
      if (manifest.icon && item.name === manifest.icon && bytes.byteLength < 512 * 1024) {
        iconDataUrl = bytesToDataUrl(bytes, guessImageMime(item.name));
      }
      if (manifest.cover && item.name === manifest.cover && bytes.byteLength < 1024 * 1024) {
        coverDataUrl = bytesToDataUrl(bytes, guessImageMime(item.name));
      }

      await writeOpfsGameFileViaWorker(manifest.id, installDir, item.name, bytes);
    }

    // Verify entry file exists and is readable in OPFS
    onProgress({ phase: 'verifying', currentFile: manifest.entry, extractedFiles: totalFiles, totalFiles, percent: 95 });
    const entryOk = await checkGameFileExists(manifest.id, installDir, manifest.entry);
    if (!entryOk) {
      throw new Error(`Xác minh thất bại: không thể đọc tệp ${manifest.entry} sau khi giải nén.`);
    }

    const now = Date.now();
    const record: InstalledGameRecord = {
      id: manifest.id,
      manifest,
      installDir,
      installState: 'Ready',
      totalBytes,
      fileCount: totalFiles,
      iconDataUrl,
      coverDataUrl,
      installedAt: existing?.installedAt ?? now,
      updatedAt: now,
      lastPlayedAt: existing?.lastPlayedAt ?? null,
      playtimeSec: existing?.playtimeSec ?? 0,
      favorite: existing?.favorite ?? false,
      achievements: existing?.achievements ?? [],
      runtimeVerifiedAt: null,
    };

    await saveGameRecord(record);

    // Clean up previous version directory AFTER new version is active (saves are untouched!)
    if (existing && existing.installDir !== installDir) {
      await removeGameVersionDir(manifest.id, existing.installDir).catch(() => {});
    }

    onProgress({ phase: 'verifying', currentFile: manifest.entry, extractedFiles: totalFiles, totalFiles, percent: 100 });
    return record;
  } catch (err) {
    // Clean up failed/cancelled staged directory without touching previous working version!
    await removeGameVersionDir(manifest.id, installDir).catch(() => {});
    throw err;
  }
}

export async function checkGameFileExists(
  gameId: string,
  installDir: string,
  relPath: string
): Promise<boolean> {
  try {
    const root = await navigator.storage.getDirectory();
    const gamesDir = await root.getDirectoryHandle(GAMES_ROOT_DIR, { create: false });
    const gameDir = await gamesDir.getDirectoryHandle(gameId, { create: false });
    let cur = await gameDir.getDirectoryHandle(installDir, { create: false });
    const parts = relPath.split('/');
    for (let i = 0; i < parts.length - 1; i++) {
      cur = await cur.getDirectoryHandle(parts[i], { create: false });
    }
    const fh = await cur.getFileHandle(parts[parts.length - 1], { create: false });
    const f = await fh.getFile();
    return f.size >= 0;
  } catch {
    return false;
  }
}

export interface GameFileEntry {
  path: string;
  blob: File;
}

/** Reads every file of an installed game version from OPFS (File objects, not copied into memory). */
export async function listGameFiles(gameId: string, installDir: string): Promise<GameFileEntry[]> {
  const root = await navigator.storage.getDirectory();
  const gamesDir = await root.getDirectoryHandle(GAMES_ROOT_DIR, { create: false });
  const gameDir = await gamesDir.getDirectoryHandle(gameId, { create: false });
  const verDir = await gameDir.getDirectoryHandle(installDir, { create: false });
  const out: GameFileEntry[] = [];
  async function walk(dir: FileSystemDirectoryHandle, prefix: string): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for await (const [name, handle] of (dir as any).entries() as AsyncIterable<[string, FileSystemHandle]>) {
      if (handle.kind === 'directory') {
        await walk(handle as FileSystemDirectoryHandle, `${prefix}${name}/`);
      } else {
        out.push({ path: `${prefix}${name}`, blob: await (handle as FileSystemFileHandle).getFile() });
      }
    }
  }
  await walk(verDir, '');
  return out;
}

async function removeGameVersionDir(gameId: string, installDir: string): Promise<void> {
  const root = await navigator.storage.getDirectory();
  const gamesDir = await root.getDirectoryHandle(GAMES_ROOT_DIR, { create: false });
  const gameDir = await gamesDir.getDirectoryHandle(gameId, { create: false });
  await gameDir.removeEntry(installDir, { recursive: true });
}

export async function uninstallGame(gameId: string, keepSaves: boolean): Promise<void> {
  try {
    const root = await navigator.storage.getDirectory();
    const gamesDir = await root.getDirectoryHandle(GAMES_ROOT_DIR, { create: false });
    await gamesDir.removeEntry(gameId, { recursive: true });
  } catch {
    // ignore if already removed
  }
  await deleteGameRecord(gameId);
  if (!keepSaves) {
    await deleteAllGameSaves(gameId);
  }
}

export async function verifyInstalledGames(): Promise<{
  total: number;
  verifiedFiles: number;
  runtimeVerified: number;
  incomplete: number;
  totalBytes: number;
}> {
  const games = await listGameRecords();
  let verifiedFiles = 0;
  let runtimeVerified = 0;
  let incomplete = 0;
  let totalBytes = 0;

  for (const g of games) {
    if (g.installState !== 'Ready') {
      incomplete++;
      continue;
    }
    totalBytes += g.totalBytes || 0;
    const ok = await checkGameFileExists(g.id, g.installDir, g.manifest.entry);
    if (ok) verifiedFiles++;
    if (g.runtimeVerifiedAt) runtimeVerified++;
  }

  return { total: games.length, verifiedFiles, runtimeVerified, incomplete, totalBytes };
}

// Keep unused helper reference clean
void writeOpfsRelativeFile;
