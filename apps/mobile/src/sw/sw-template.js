/* FlightOS Service Worker — Offline Application Shell + Virtual Game Filesystem (OPFS) */
const CACHE_NAME = __CACHE_NAME__;
const PRECACHE_ASSETS = __PRECACHE_ASSETS__;
const GAMES_ROOT_DIR = 'flightos-games';
const GAME_ROUTE_PREFIX = '__flightos_game__/';

const MIME_MAP = {
  html: 'text/html; charset=utf-8',
  htm: 'text/html; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  ico: 'image/x-icon',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  ogg: 'audio/ogg',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  wasm: 'application/wasm',
  glb: 'model/gltf-binary',
  gltf: 'model/gltf+json',
  txt: 'text/plain; charset=utf-8',
};

function guessMime(path) {
  const ext = (path.split('.').pop() || '').toLowerCase();
  return MIME_MAP[ext] || 'application/octet-stream';
}

function isSafeSeg(seg) {
  return Boolean(seg) && seg !== '.' && seg !== '..' && !seg.includes('\\') && !seg.includes('\0');
}

async function serveVirtualGameAsset(request, relAfterPrefix) {
  const clean = decodeURIComponent(relAfterPrefix.split('?')[0]);
  const parts = clean.split('/').filter(Boolean);
  // Format: <gameId>/<installDir>/<...assetPath>
  if (parts.length < 3 || !parts.every(isSafeSeg)) {
    return new Response('Invalid game asset path', { status: 400 });
  }

  const [gameId, installDir, ...assetParts] = parts;
  try {
    const root = await navigator.storage.getDirectory();
    const gamesDir = await root.getDirectoryHandle(GAMES_ROOT_DIR, { create: false });
    const gameDir = await gamesDir.getDirectoryHandle(gameId, { create: false });
    let cur = await gameDir.getDirectoryHandle(installDir, { create: false });
    for (let i = 0; i < assetParts.length - 1; i++) {
      cur = await cur.getDirectoryHandle(assetParts[i], { create: false });
    }
    const fh = await cur.getFileHandle(assetParts[assetParts.length - 1], { create: false });
    const file = await fh.getFile();
    const mime = guessMime(assetParts[assetParts.length - 1]);

    const headers = new Headers({
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    });

    // Restrict external network access inside game HTML documents
    if (mime.startsWith('text/html')) {
      headers.set(
        'Content-Security-Policy',
        "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob:; font-src 'self' data: blob:; worker-src 'self' blob:;"
      );
    }

    const rangeHeader = request.headers.get('Range');
    if (rangeHeader && file.size > 0) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (m) {
        const start = m[1] === '' ? Math.max(0, file.size - Number(m[2])) : Number(m[1]);
        const end = m[2] === '' ? file.size - 1 : Math.min(file.size - 1, Number(m[2]));
        if (start >= file.size || start > end) {
          headers.set('Content-Range', `bytes */${file.size}`);
          return new Response(null, { status: 416, headers });
        }
        const slice = file.slice(start, end + 1);
        headers.set('Content-Range', `bytes ${start}-${end}/${file.size}`);
        headers.set('Content-Length', String(slice.size));
        return new Response(slice, { status: 206, headers });
      }
    }

    headers.set('Content-Length', String(file.size));
    return new Response(file, { status: 200, headers });
  } catch {
    return new Response('Game asset not found in offline storage', { status: 404 });
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      for (const asset of PRECACHE_ASSETS) {
        const url = new URL(asset, self.registration.scope);
        const response = await fetch(url, { cache: 'reload' });
        if (!response.ok) {
          throw new Error(`Failed to precache ${asset}: HTTP ${response.status}`);
        }
        await cache.put(url, response);
      }
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('flightos-shell-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'FLIGHTOS_SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'FLIGHTOS_GET_CACHE_INFO') {
    event.ports?.[0]?.postMessage({
      cacheName: CACHE_NAME,
      expectedCount: PRECACHE_ASSETS.length,
    });
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Virtual Game Filesystem route: ./__flightos_game__/<gameId>/<installDir>/<asset>
  const scopePath = new URL(self.registration.scope).pathname;
  if (url.pathname.startsWith(scopePath + GAME_ROUTE_PREFIX)) {
    const rel = url.pathname.slice((scopePath + GAME_ROUTE_PREFIX).length);
    event.respondWith(serveVirtualGameAsset(request, rel));
    return;
  }

  // App-shell navigation
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const indexUrl = new URL('./index.html', self.registration.scope);
        const rootUrl = new URL('./', self.registration.scope);
        const cached = (await cache.match(indexUrl)) || (await cache.match(rootUrl));
        if (cached) return cached;
        try {
          return await fetch(request);
        } catch {
          return new Response('FlightOS is offline and app shell is not cached yet.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          });
        }
      })()
    );
    return;
  }

  // Static app-shell assets: cache-first
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: false });
      if (cached) return cached;
      try {
        return await fetch(request);
      } catch {
        return new Response('Offline', { status: 503 });
      }
    })()
  );
});
