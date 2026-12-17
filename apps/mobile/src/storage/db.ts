import type { GameSaveRecord, InstalledGameRecord, VideoRecord } from '../types';

const DB_NAME = 'flightos-db';
const DB_VERSION = 2; // Non-destructive upgrade: preserves 'videos' & 'kv', adds 'games' & 'game_saves'
const STORE_VIDEOS = 'videos';
const STORE_KV = 'kv';
const STORE_GAMES = 'games';
const STORE_GAME_SAVES = 'game_saves';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_VIDEOS)) {
        const store = db.createObjectStore(STORE_VIDEOS, { keyPath: 'id' });
        store.createIndex('addedAt', 'addedAt', { unique: false });
        store.createIndex('lastPlayedAt', 'lastPlayedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(STORE_GAMES)) {
        const gStore = db.createObjectStore(STORE_GAMES, { keyPath: 'id' });
        gStore.createIndex('lastPlayedAt', 'lastPlayedAt', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORE_GAME_SAVES)) {
        const sStore = db.createObjectStore(STORE_GAME_SAVES, { keyPath: 'key' });
        sStore.createIndex('gameId', 'gameId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

export async function probeIndexedDB(): Promise<{ ok: boolean; detail: string }> {
  try {
    const db = await openDB();
    const probeKey = '__idb_probe__';
    const probeVal = { key: probeKey, ts: Date.now() };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put(probeVal);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    const readBack = await new Promise<{ key: string; ts: number } | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(probeKey);
      req.onsuccess = () => resolve(req.result as { key: string; ts: number } | undefined);
      req.onerror = () => reject(req.error);
    });
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).delete(probeKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    if (!readBack || readBack.ts !== probeVal.ts) {
      return { ok: false, detail: 'Read-back verification mismatch.' };
    }
    return { ok: true, detail: 'Open, write, read, and delete verified.' };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
}

export async function saveVideoRecord(record: VideoRecord): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      tx.objectStore(STORE_VIDEOS).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getVideoRecord(id: string): Promise<VideoRecord | null> {
  const db = await openDB();
  try {
    return await new Promise<VideoRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).get(id);
      req.onsuccess = () => resolve((req.result as VideoRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function listVideoRecords(): Promise<VideoRecord[]> {
  const db = await openDB();
  try {
    const records = await new Promise<VideoRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readonly');
      const req = tx.objectStore(STORE_VIDEOS).getAll();
      req.onsuccess = () => resolve((req.result as VideoRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    return records.sort((a, b) => b.addedAt - a.addedAt);
  } finally {
    db.close();
  }
}

export async function deleteVideoRecord(id: string): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      tx.objectStore(STORE_VIDEOS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function updatePlaybackProgress(
  id: string,
  patch: Partial<
    Pick<
      VideoRecord,
      | 'currentTimeSec'
      | 'playbackRate'
      | 'watched'
      | 'lastPlayedAt'
      | 'durationSec'
      | 'width'
      | 'height'
      | 'codecInfo'
      | 'favorite'
      | 'playlist'
      | 'channel'
      | 'category'
      | 'title'
      | 'thumbnailDataUrl'
      | 'subtitleVtt'
      | 'subtitleLabel'
      | 'offlineVerifiedAt'
    >
  >
): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_VIDEOS, 'readwrite');
      const store = tx.objectStore(STORE_VIDEOS);
      const getReq = store.get(id);
      getReq.onsuccess = () => {
        const existing = getReq.result as VideoRecord | undefined;
        if (!existing) return;
        store.put({ ...existing, ...patch });
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function setKV(key: string, value: unknown): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readwrite');
      tx.objectStore(STORE_KV).put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getKV<T>(key: string): Promise<T | null> {
  const db = await openDB();
  try {
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const req = tx.objectStore(STORE_KV).get(key);
      req.onsuccess = () => {
        const row = req.result as { key: string; value: T } | undefined;
        resolve(row ? row.value : null);
      };
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/* ==================== GAMES & SAVES STORES ==================== */

export async function saveGameRecord(record: InstalledGameRecord): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GAMES, 'readwrite');
      tx.objectStore(STORE_GAMES).put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getGameRecord(id: string): Promise<InstalledGameRecord | null> {
  const db = await openDB();
  try {
    return await new Promise<InstalledGameRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_GAMES, 'readonly');
      const req = tx.objectStore(STORE_GAMES).get(id);
      req.onsuccess = () => resolve((req.result as InstalledGameRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function listGameRecords(): Promise<InstalledGameRecord[]> {
  const db = await openDB();
  try {
    const records = await new Promise<InstalledGameRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_GAMES, 'readonly');
      const req = tx.objectStore(STORE_GAMES).getAll();
      req.onsuccess = () => resolve((req.result as InstalledGameRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    return records.sort((a, b) => (b.lastPlayedAt ?? b.installedAt) - (a.lastPlayedAt ?? a.installedAt));
  } finally {
    db.close();
  }
}

export async function deleteGameRecord(id: string): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GAMES, 'readwrite');
      tx.objectStore(STORE_GAMES).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function putGameSave(save: GameSaveRecord): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GAME_SAVES, 'readwrite');
      tx.objectStore(STORE_GAME_SAVES).put(save);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function getGameSave(gameId: string, slot: string): Promise<GameSaveRecord | null> {
  const db = await openDB();
  try {
    return await new Promise<GameSaveRecord | null>((resolve, reject) => {
      const tx = db.transaction(STORE_GAME_SAVES, 'readonly');
      const req = tx.objectStore(STORE_GAME_SAVES).get(`${gameId}::${slot}`);
      req.onsuccess = () => resolve((req.result as GameSaveRecord | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function listGameSaves(gameId: string): Promise<GameSaveRecord[]> {
  const db = await openDB();
  try {
    return await new Promise<GameSaveRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_GAME_SAVES, 'readonly');
      const idx = tx.objectStore(STORE_GAME_SAVES).index('gameId');
      const req = idx.getAll(IDBKeyRange.only(gameId));
      req.onsuccess = () => resolve((req.result as GameSaveRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

export async function deleteGameSave(gameId: string, slot: string): Promise<void> {
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GAME_SAVES, 'readwrite');
      tx.objectStore(STORE_GAME_SAVES).delete(`${gameId}::${slot}`);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function deleteAllGameSaves(gameId: string): Promise<void> {
  const existing = await listGameSaves(gameId);
  const db = await openDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_GAME_SAVES, 'readwrite');
      const store = tx.objectStore(STORE_GAME_SAVES);
      for (const s of existing) store.delete(s.key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
