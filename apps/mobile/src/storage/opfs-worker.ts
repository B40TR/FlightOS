/// <reference lib="webworker" />

const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MB incremental chunks — never loads whole file into RAM
const MEDIA_DIR = 'flightos-media';

interface WriteRequest {
  type: 'write';
  jobId: string;
  fileName: string;
  file: File;
}

interface CancelRequest {
  type: 'cancel';
  jobId: string;
}

interface ProbeRequest {
  type: 'probe';
}

type WorkerRequest = WriteRequest | CancelRequest | ProbeRequest;

const cancelledJobs = new Set<string>();

async function getMediaDir(): Promise<FileSystemDirectoryHandle> {
  const root = await navigator.storage.getDirectory();
  return root.getDirectoryHandle(MEDIA_DIR, { create: true });
}

async function handleProbe(): Promise<void> {
  try {
    const dir = await getMediaDir();
    const probeName = `__probe_${Date.now()}.tmp`;
    const fileHandle = await dir.getFileHandle(probeName, { create: true });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const syncCapable = typeof (fileHandle as any).createSyncAccessHandle === 'function';
    if (!syncCapable) {
      await dir.removeEntry(probeName).catch(() => {});
      self.postMessage({ type: 'probe-result', ok: false, syncAccess: false, detail: 'createSyncAccessHandle not available' });
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const accessHandle = await (fileHandle as any).createSyncAccessHandle();
    try {
      const payload = new TextEncoder().encode('FlightOS-OPFS-Sync-OK');
      accessHandle.truncate(0);
      accessHandle.write(payload, { at: 0 });
      accessHandle.flush();
      const readBuf = new Uint8Array(payload.byteLength);
      accessHandle.read(readBuf, { at: 0 });
      const text = new TextDecoder().decode(readBuf);
      if (text !== 'FlightOS-OPFS-Sync-OK') {
        throw new Error('SyncAccessHandle read-back mismatch');
      }
    } finally {
      accessHandle.close();
      await dir.removeEntry(probeName).catch(() => {});
    }
    self.postMessage({
      type: 'probe-result',
      ok: true,
      syncAccess: true,
      detail: 'OPFS Worker createSyncAccessHandle write/read/delete verified.',
    });
  } catch (err) {
    self.postMessage({
      type: 'probe-result',
      ok: false,
      syncAccess: false,
      detail: err instanceof Error ? err.message : String(err),
    });
  }
}

async function handleWrite(req: WriteRequest): Promise<void> {
  const { jobId, fileName, file } = req;
  const startMs = performance.now();
  let dir: FileSystemDirectoryHandle | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let accessHandle: any = null;

  try {
    dir = await getMediaDir();
    const fileHandle = await dir.getFileHandle(fileName, { create: true });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (typeof (fileHandle as any).createSyncAccessHandle !== 'function') {
      throw new Error('createSyncAccessHandle unsupported in worker');
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    accessHandle = await (fileHandle as any).createSyncAccessHandle();
    accessHandle.truncate(0);

    const totalBytes = file.size;
    let offset = 0;
    let lastReportMs = 0;

    while (offset < totalBytes) {
      if (cancelledJobs.has(jobId)) {
        throw new Error('IMPORT_CANCELLED');
      }

      const end = Math.min(offset + CHUNK_SIZE, totalBytes);
      const slice = file.slice(offset, end);
      const buffer = await slice.arrayBuffer();
      const view = new Uint8Array(buffer);
      const written = accessHandle.write(view, { at: offset });
      if (written !== view.byteLength) {
        throw new Error(`Short write: expected ${view.byteLength}, wrote ${written}`);
      }
      offset += written;

      const now = performance.now();
      if (now - lastReportMs >= 120 || offset >= totalBytes) {
        lastReportMs = now;
        const elapsedSec = Math.max((now - startMs) / 1000, 0.001);
        const throughputMBps = offset / (1024 * 1024) / elapsedSec;
        self.postMessage({
          type: 'progress',
          jobId,
          writtenBytes: offset,
          totalBytes,
          throughputMBps,
        });
      }
    }

    accessHandle.flush();
    const finalSize = accessHandle.getSize();
    accessHandle.close();
    accessHandle = null;

    if (finalSize !== totalBytes) {
      await dir.removeEntry(fileName).catch(() => {});
      throw new Error(`Verification failed: expected ${totalBytes} bytes, got ${finalSize} bytes`);
    }

    const durationMs = Math.max(1, Math.round(performance.now() - startMs));
    const throughputMBps = totalBytes / (1024 * 1024) / (durationMs / 1000);

    self.postMessage({
      type: 'done',
      jobId,
      sizeBytes: finalSize,
      durationMs,
      throughputMBps,
    });
  } catch (err) {
    if (accessHandle) {
      try {
        accessHandle.close();
      } catch {
        // ignore close error
      }
    }
    if (dir) {
      await dir.removeEntry(fileName).catch(() => {});
    }
    const isCancelled = cancelledJobs.has(jobId) || (err instanceof Error && err.message === 'IMPORT_CANCELLED');
    cancelledJobs.delete(jobId);
    self.postMessage({
      type: isCancelled ? 'cancelled' : 'error',
      jobId,
      error: isCancelled ? 'Import cancelled by user.' : err instanceof Error ? err.message : String(err),
    });
  }
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'probe') {
    void handleProbe();
  } else if (msg.type === 'cancel') {
    cancelledJobs.add(msg.jobId);
  } else if (msg.type === 'write') {
    cancelledJobs.delete(msg.jobId);
    void handleWrite(msg);
  }
};
