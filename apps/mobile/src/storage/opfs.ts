import type { StorageStrategy } from '../types';

const MEDIA_DIR = 'flightos-media';
const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB chunks for createWritable fallback

export interface OpfsProbeResult {
  available: boolean;
  preferredMode: StorageStrategy | null;
  syncAccessSupported: boolean;
  writableSupported: boolean;
  detail: string;
}

export interface StorageEstimateInfo {
  supported: boolean;
  quotaBytes: number | null;
  usageBytes: number | null;
  remainingBytes: number | null;
}

export interface ImportProgress {
  writtenBytes: number;
  totalBytes: number;
  percent: number;
  throughputMBps: number;
}

export interface ImportResult {
  opfsPath: string;
  sizeBytes: number;
  durationMs: number;
  throughputMBps: number;
  strategy: StorageStrategy;
}

let activeImportRunning = false;

export function isImportRunning(): boolean {
  return activeImportRunning;
}

export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  if (!navigator.storage || typeof navigator.storage.estimate !== 'function') {
    return { supported: false, quotaBytes: null, usageBytes: null, remainingBytes: null };
  }
  try {
    const est = await navigator.storage.estimate();
    const quota = typeof est.quota === 'number' ? est.quota : null;
    const usage = typeof est.usage === 'number' ? est.usage : null;
    const remaining = quota !== null && usage !== null ? Math.max(0, quota - usage) : null;
    return { supported: true, quotaBytes: quota, usageBytes: usage, remainingBytes: remaining };
  } catch {
    return { supported: false, quotaBytes: null, usageBytes: null, remainingBytes: null };
  }
}

export async function checkPersistentStorage(): Promise<{
  supported: boolean;
  persisted: boolean;
}> {
  if (!navigator.storage || typeof navigator.storage.persisted !== 'function') {
    return { supported: false, persisted: false };
  }
  try {
    const persisted = await navigator.storage.persisted();
    return { supported: true, persisted };
  } catch {
    return { supported: false, persisted: false };
  }
}

export async function requestPersistentStorage(): Promise<{
  supported: boolean;
  granted: boolean;
}> {
  if (!navigator.storage || typeof navigator.storage.persist !== 'function') {
    return { supported: false, granted: false };
  }
  try {
    const granted = await navigator.storage.persist();
    return { supported: true, granted };
  } catch {
    return { supported: false, granted: false };
  }
}

function probeWorkerSyncAccess(): Promise<{ ok: boolean; detail: string }> {
  return new Promise((resolve) => {
    try {
      const worker = new Worker(new URL('./opfs-worker.ts', import.meta.url), {
        type: 'module',
      });
      const timer = window.setTimeout(() => {
        worker.terminate();
        resolve({ ok: false, detail: 'Worker OPFS probe timed out.' });
      }, 5000);

      worker.onmessage = (event) => {
        if (event.data?.type === 'probe-result') {
          window.clearTimeout(timer);
          worker.terminate();
          resolve({ ok: Boolean(event.data.ok), detail: String(event.data.detail ?? '') });
        }
      };
      worker.onerror = (err) => {
        window.clearTimeout(timer);
        worker.terminate();
        resolve({ ok: false, detail: err.message || 'Worker error during OPFS probe.' });
      };
      worker.postMessage({ type: 'probe' });
    } catch (err) {
      resolve({ ok: false, detail: err instanceof Error ? err.message : String(err) });
    }
  });
}

async function probeMainWritable(): Promise<{ ok: boolean; detail: string }> {
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(MEDIA_DIR, { create: true });
    const name = `__probe_w_${Date.now()}.tmp`;
    const fh = await dir.getFileHandle(name, { create: true });
    if (typeof fh.createWritable !== 'function') {
      await dir.removeEntry(name).catch(() => {});
      return { ok: false, detail: 'createWritable not available' };
    }
    const writable = await fh.createWritable();
    await writable.write(new TextEncoder().encode('FlightOS-Writable-OK'));
    await writable.close();
    const file = await fh.getFile();
    const text = await file.text();
    await dir.removeEntry(name).catch(() => {});
    if (text !== 'FlightOS-Writable-OK') {
      return { ok: false, detail: 'createWritable read-back mismatch' };
    }
    return { ok: true, detail: 'OPFS createWritable verified.' };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

export async function probeOPFS(): Promise<OpfsProbeResult> {
  if (!navigator.storage || typeof navigator.storage.getDirectory !== 'function') {
    return {
      available: false,
      preferredMode: null,
      syncAccessSupported: false,
      writableSupported: false,
      detail: 'navigator.storage.getDirectory is not supported in this context.',
    };
  }

  const [syncRes, writableRes] = await Promise.all([
    probeWorkerSyncAccess(),
    probeMainWritable(),
  ]);

  if (syncRes.ok) {
    return {
      available: true,
      preferredMode: 'opfs-sync-worker',
      syncAccessSupported: true,
      writableSupported: writableRes.ok,
      detail: `${syncRes.detail}${writableRes.ok ? ' (createWritable also available)' : ' (iOS WebKit worker mode)'}`,
    };
  }

  if (writableRes.ok) {
    return {
      available: true,
      preferredMode: 'opfs-writable',
      syncAccessSupported: false,
      writableSupported: true,
      detail: writableRes.detail,
    };
  }

  return {
    available: false,
    preferredMode: null,
    syncAccessSupported: false,
    writableSupported: false,
    detail: `SyncAccess: ${syncRes.detail} | Writable: ${writableRes.detail}`,
  };
}

function importViaWorker(
  file: File,
  opfsFileName: string,
  onProgress: (p: ImportProgress) => void,
  signal?: AbortSignal
): Promise<ImportResult> {
  return new Promise((resolve, reject) => {
    const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const worker = new Worker(new URL('./opfs-worker.ts', import.meta.url), {
      type: 'module',
    });

    const onAbort = () => {
      worker.postMessage({ type: 'cancel', jobId });
    };
    signal?.addEventListener('abort', onAbort, { once: true });

    const cleanup = () => {
      signal?.removeEventListener('abort', onAbort);
      worker.terminate();
    };

    worker.onmessage = (event) => {
      const msg = event.data;
      if (msg.jobId !== jobId) return;
      if (msg.type === 'progress') {
        const percent = msg.totalBytes > 0 ? Math.min(100, (msg.writtenBytes / msg.totalBytes) * 100) : 0;
        onProgress({
          writtenBytes: msg.writtenBytes,
          totalBytes: msg.totalBytes,
          percent,
          throughputMBps: msg.throughputMBps,
        });
      } else if (msg.type === 'done') {
        cleanup();
        resolve({
          opfsPath: opfsFileName,
          sizeBytes: msg.sizeBytes,
          durationMs: msg.durationMs,
          throughputMBps: msg.throughputMBps,
          strategy: 'opfs-sync-worker',
        });
      } else if (msg.type === 'cancelled') {
        cleanup();
        reject(new DOMException('Import cancelled', 'AbortError'));
      } else if (msg.type === 'error') {
        cleanup();
        reject(new Error(msg.error || 'OPFS worker import failed'));
      }
    };

    worker.onerror = (err) => {
      cleanup();
      reject(new Error(err.message || 'OPFS worker crashed during import'));
    };

    worker.postMessage({ type: 'write', jobId, fileName: opfsFileName, file });
  });
}

async function importViaWritable(
  file: File,
  opfsFileName: string,
  onProgress: (p: ImportProgress) => void,
  signal?: AbortSignal
): Promise<ImportResult> {
  const startMs = performance.now();
  const root = await navigator.storage.getDirectory();
  const dir = await root.getDirectoryHandle(MEDIA_DIR, { create: true });
  const fh = await dir.getFileHandle(opfsFileName, { create: true });
  const writable = await fh.createWritable();

  let offset = 0;
  const totalBytes = file.size;

  try {
    while (offset < totalBytes) {
      if (signal?.aborted) {
        throw new DOMException('Import cancelled', 'AbortError');
      }
      const end = Math.min(offset + CHUNK_SIZE, totalBytes);
      const buf = await file.slice(offset, end).arrayBuffer();
      await writable.write(buf);
      offset = end;

      const elapsedSec = Math.max((performance.now() - startMs) / 1000, 0.001);
      onProgress({
        writtenBytes: offset,
        totalBytes,
        percent: totalBytes > 0 ? Math.min(100, (offset / totalBytes) * 100) : 100,
        throughputMBps: offset / (1024 * 1024) / elapsedSec,
      });
    }
    await writable.close();
  } catch (err) {
    await writable.abort().catch(() => {});
    await dir.removeEntry(opfsFileName).catch(() => {});
    throw err;
  }

  const stored = await fh.getFile();
  if (stored.size !== totalBytes) {
    await dir.removeEntry(opfsFileName).catch(() => {});
    throw new Error(`Size verification failed: expected ${totalBytes}, got ${stored.size}`);
  }

  const durationMs = Math.max(1, Math.round(performance.now() - startMs));
  return {
    opfsPath: opfsFileName,
    sizeBytes: stored.size,
    durationMs,
    throughputMBps: totalBytes / (1024 * 1024) / (durationMs / 1000),
    strategy: 'opfs-writable',
  };
}

export async function importFileToOPFS(
  file: File,
  id: string,
  preferredMode: StorageStrategy,
  onProgress: (p: ImportProgress) => void,
  signal?: AbortSignal
): Promise<ImportResult> {
  if (activeImportRunning) {
    throw new Error('Another import is already in progress. Wait or cancel it first.');
  }
  activeImportRunning = true;
  const safeExt = (file.name.split('.').pop() || 'mp4').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'mp4';
  const opfsFileName = `${id}.${safeExt}`;

  try {
    const result =
      preferredMode === 'opfs-sync-worker'
        ? await importViaWorker(file, opfsFileName, onProgress, signal)
        : await importViaWritable(file, opfsFileName, onProgress, signal);

    // Final readability verification: read first 16 bytes
    const storedFile = await getOPFSFile(result.opfsPath);
    if (!storedFile || storedFile.size !== file.size) {
      await deleteOPFSFile(result.opfsPath);
      throw new Error('Stored file failed post-import readability check.');
    }
    const headerBuf = await storedFile.slice(0, Math.min(16, storedFile.size)).arrayBuffer();
    if (file.size > 0 && headerBuf.byteLength === 0) {
      await deleteOPFSFile(result.opfsPath);
      throw new Error('Stored file header could not be read.');
    }
    return result;
  } finally {
    activeImportRunning = false;
  }
}

export async function getOPFSFile(opfsPath: string): Promise<File | null> {
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(MEDIA_DIR, { create: false });
    const fh = await dir.getFileHandle(opfsPath, { create: false });
    return await fh.getFile();
  } catch {
    return null;
  }
}

export async function deleteOPFSFile(opfsPath: string): Promise<void> {
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(MEDIA_DIR, { create: false });
    await dir.removeEntry(opfsPath);
  } catch {
    // ignore if already gone
  }
}

export async function cleanupOrphanOPFSFiles(validPaths: Set<string>): Promise<number> {
  let removed = 0;
  try {
    const root = await navigator.storage.getDirectory();
    const dir = await root.getDirectoryHandle(MEDIA_DIR, { create: false });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    for await (const [name] of (dir as any).entries() as AsyncIterable<[string, FileSystemHandle]>) {
      if (name.startsWith('__part_')) continue; // preserve resumable Direct Sync partial files
      if (!validPaths.has(name)) {
        await dir.removeEntry(name).catch(() => {});
        removed++;
      }
    }
  } catch {
    // media dir may not exist yet
  }
  return removed;
}

export class OpfsStreamWriter {
  private worker: Worker;
  private reqSeq = 0;
  private pending = new Map<number, { resolve: (v: Record<string, unknown>) => void; reject: (e: Error) => void }>();

  constructor() {
    this.worker = new Worker(new URL('./opfs-worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (ev) => {
      const data = ev.data as Record<string, unknown>;
      const reqId = Number(data.reqId || 0);
      const entry = this.pending.get(reqId);
      if (!entry) return;
      this.pending.delete(reqId);
      if (data.type === 'stream-error') {
        entry.reject(new Error(String(data.error || 'OPFS stream error')));
      } else {
        entry.resolve(data);
      }
    };
    this.worker.onerror = (err) => {
      for (const [, entry] of this.pending) {
        entry.reject(new Error(err.message || 'OPFS stream worker crashed'));
      }
      this.pending.clear();
    };
  }

  private call(msg: Record<string, unknown>): Promise<Record<string, unknown>> {
    const reqId = ++this.reqSeq;
    return new Promise((resolve, reject) => {
      this.pending.set(reqId, { resolve, reject });
      this.worker.postMessage({ ...msg, reqId });
    });
  }

  async open(tempName: string, resumeOffset = 0): Promise<number> {
    const res = await this.call({ type: 'stream-open', tempName, resumeOffset });
    return Number(res.resumeAt || 0);
  }

  writeChunk(offset: number, buffer: ArrayBuffer, byteOffset: number, byteLength: number): void {
    this.worker.postMessage(
      { type: 'stream-write', offset, byteOffset, byteLength, buffer },
      [buffer]
    );
  }

  async flush(): Promise<number> {
    const res = await this.call({ type: 'stream-flush' });
    return Number(res.size || 0);
  }

  async finalize(
    expectedSize: number,
    expectedHash: string,
    blockSize: number,
    targetName: string | null
  ): Promise<{ size: number; rootHash: string; fileName: string }> {
    const res = await this.call({
      type: 'stream-finalize',
      expectedSize,
      expectedHash,
      blockSize,
      targetName,
    });
    return {
      size: Number(res.size || 0),
      rootHash: String(res.rootHash || ''),
      fileName: String(res.fileName || ''),
    };
  }

  async abort(keepPartial: boolean): Promise<void> {
    await this.call({ type: 'stream-abort', keepPartial }).catch(() => {});
  }

  dispose(): void {
    this.worker.terminate();
    this.pending.clear();
  }
}
