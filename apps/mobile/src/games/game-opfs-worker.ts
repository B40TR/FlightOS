/// <reference lib="webworker" />

const GAMES_ROOT_DIR = 'flightos-games';

interface WriteGameFileMsg {
  gameId: string;
  installDir: string;
  relPath: string;
  bytes: Uint8Array;
}

self.onmessage = async (event: MessageEvent<WriteGameFileMsg>) => {
  const { gameId, installDir, relPath, bytes } = event.data;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let accessHandle: any = null;
  try {
    const root = await navigator.storage.getDirectory();
    const gamesDir = await root.getDirectoryHandle(GAMES_ROOT_DIR, { create: true });
    const gameDir = await gamesDir.getDirectoryHandle(gameId, { create: true });
    let cur = await gameDir.getDirectoryHandle(installDir, { create: true });

    const parts = relPath.split('/');
    for (let i = 0; i < parts.length - 1; i++) {
      cur = await cur.getDirectoryHandle(parts[i], { create: true });
    }
    const fh = await cur.getFileHandle(parts[parts.length - 1], { create: true });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    accessHandle = await (fh as any).createSyncAccessHandle();
    accessHandle.truncate(0);
    accessHandle.write(bytes, { at: 0 });
    accessHandle.flush();
    accessHandle.close();
    accessHandle = null;
    self.postMessage({ ok: true });
  } catch (err) {
    if (accessHandle) {
      try { accessHandle.close(); } catch { /* ignore */ }
    }
    self.postMessage({ ok: false, error: err instanceof Error ? err.message : String(err) });
  }
};
