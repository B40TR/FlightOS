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

interface StreamOpenRequest {
  type: 'stream-open';
  reqId: number;
  tempName: string;
  resumeOffset: number;
}

interface StreamWriteRequest {
  type: 'stream-write';
  offset: number;
  byteOffset: number;
  byteLength: number;
  buffer: ArrayBuffer;
}

interface StreamFlushRequest {
  type: 'stream-flush';
  reqId: number;
}

interface StreamFinalizeRequest {
  type: 'stream-finalize';
  reqId: number;
  expectedSize: number;
  expectedHash: string;
  blockSize: number;
  targetName: string | null;
}

interface StreamAbortRequest {
  type: 'stream-abort';
  reqId: number;
  keepPartial: boolean;
}

type WorkerRequest =
  | WriteRequest
  | CancelRequest
  | ProbeRequest
  | StreamOpenRequest
  | StreamWriteRequest
  | StreamFlushRequest
  | StreamFinalizeRequest
  | StreamAbortRequest;

const cancelledJobs = new Set<string>();

// Streaming Direct Sync state (serialized via streamChain so chunks never race)
let streamDir: FileSystemDirectoryHandle | null = null;
let streamTempName = '';
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let streamHandle: any = null;
let streamChain: Promise<void> = Promise.resolve();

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

async function handleStreamMessage(
  msg: StreamOpenRequest | StreamWriteRequest | StreamFlushRequest | StreamFinalizeRequest | StreamAbortRequest
): Promise<void> {
  if (msg.type === 'stream-open') {
    if (streamHandle) {
      try {
        streamHandle.close();
      } catch {
        // ignore
      }
      streamHandle = null;
    }
    streamDir = await getMediaDir();
    streamTempName = msg.tempName;
    const fh = await streamDir.getFileHandle(msg.tempName, { create: true });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    if (typeof (fh as any).createSyncAccessHandle !== 'function') {
      throw new Error('createSyncAccessHandle unsupported in worker');
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    streamHandle = await (fh as any).createSyncAccessHandle();
    const existingSize = streamHandle.getSize();
    const resumeAt = msg.resumeOffset > 0 && msg.resumeOffset <= existingSize ? msg.resumeOffset : 0;
    streamHandle.truncate(resumeAt);
    streamHandle.flush();
    self.postMessage({ type: 'stream-opened', reqId: msg.reqId, resumeAt });
    return;
  }

  if (msg.type === 'stream-write') {
    if (!streamHandle) return;
    const view = new Uint8Array(msg.buffer, msg.byteOffset, msg.byteLength);
    const written = streamHandle.write(view, { at: msg.offset });
    if (written !== msg.byteLength) {
      throw new Error(`Short OPFS write: expected ${msg.byteLength}, wrote ${written}`);
    }
    return;
  }

  if (msg.type === 'stream-flush') {
    let size = 0;
    if (streamHandle) {
      streamHandle.flush();
      size = streamHandle.getSize();
    }
    self.postMessage({ type: 'stream-flushed', reqId: msg.reqId, size });
    return;
  }

  if (msg.type === 'stream-finalize') {
    if (!streamHandle || !streamDir) {
      throw new Error('No active OPFS stream to finalize');
    }
    streamHandle.flush();
    const actualSize = streamHandle.getSize();
    if (actualSize !== msg.expectedSize) {
      streamHandle.close();
      streamHandle = null;
      throw new Error(`Size mismatch: expected ${msg.expectedSize}, got ${actualSize}`);
    }

    // Hardware-accelerated 4 MB block-tree SHA-256 verification
    const blockSize = msg.blockSize || 4 * 1024 * 1024;
    const readBuf = new Uint8Array(blockSize);
    const blockHashes: Uint8Array[] = [];
    let off = 0;
    while (off < actualSize) {
      const n = Math.min(blockSize, actualSize - off);
      const slice = n === blockSize ? readBuf : readBuf.subarray(0, n);
      streamHandle.read(slice, { at: off });
      const digest = await crypto.subtle.digest('SHA-256', slice);
      blockHashes.push(new Uint8Array(digest));
      off += n;
    }
    const combined = new Uint8Array(blockHashes.length * 32);
    for (let i = 0; i < blockHashes.length; i++) {
      combined.set(blockHashes[i], i * 32);
    }
    const rootDigest = new Uint8Array(await crypto.subtle.digest('SHA-256', combined));
    const actualHash = Array.from(rootDigest)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');

    if (msg.expectedHash && actualHash !== msg.expectedHash) {
      streamHandle.close();
      streamHandle = null;
      await streamDir.removeEntry(streamTempName).catch(() => {});
      throw new Error(`Integrity hash mismatch: expected ${msg.expectedHash.slice(0, 12)}, got ${actualHash.slice(0, 12)}`);
    }

    let finalName = streamTempName;
    if (msg.targetName && msg.targetName !== streamTempName) {
      // Copy into final target name via SyncAccessHandle inside worker (works on all WebKit/Chromium versions)
      const destFh = await streamDir.getFileHandle(msg.targetName, { create: true });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const destHandle = await (destFh as any).createSyncAccessHandle();
      try {
        destHandle.truncate(0);
        let copyOff = 0;
        while (copyOff < actualSize) {
          const n = Math.min(blockSize, actualSize - copyOff);
          const slice = n === blockSize ? readBuf : readBuf.subarray(0, n);
          streamHandle.read(slice, { at: copyOff });
          destHandle.write(slice, { at: copyOff });
          copyOff += n;
        }
        destHandle.flush();
      } finally {
        destHandle.close();
      }
      streamHandle.close();
      streamHandle = null;
      await streamDir.removeEntry(streamTempName).catch(() => {});
      finalName = msg.targetName;
    } else {
      streamHandle.close();
      streamHandle = null;
    }

    self.postMessage({
      type: 'stream-finalized',
      reqId: msg.reqId,
      size: actualSize,
      rootHash: actualHash,
      fileName: finalName,
    });
    return;
  }

  if (msg.type === 'stream-abort') {
    if (streamHandle) {
      try {
        streamHandle.flush();
        streamHandle.close();
      } catch {
        // ignore
      }
      streamHandle = null;
    }
    if (!msg.keepPartial && streamDir && streamTempName) {
      await streamDir.removeEntry(streamTempName).catch(() => {});
    }
    self.postMessage({ type: 'stream-aborted', reqId: msg.reqId });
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
  } else {
    streamChain = streamChain
      .then(() => handleStreamMessage(msg))
      .catch((err) => {
        const reqId = 'reqId' in msg ? msg.reqId : 0;
        self.postMessage({
          type: 'stream-error',
          reqId,
          error: err instanceof Error ? err.message : String(err),
        });
      });
  }
};
