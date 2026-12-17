/* FlightOS Service Worker — Offline Application Shell (No Media Caching) */
const CACHE_NAME = "flightos-shell-v0.1.0-mxqyr25c";
const PRECACHE_ASSETS = [
  "./",
  "./assets/index-aAH_HnFY.js",
  "./assets/index-bVByPnBT.css",
  "./assets/opfs-worker-DxGTv2Af.js",
  "./icons/icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./index.html",
  "./manifest.webmanifest",
  "./precache-manifest.json"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      // Fetch and cache every shell asset atomically; if any fails, install fails cleanly
      // so the previous verified cache is never overwritten with a broken shell.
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

// Manual update activation only (Flight Mode Release Freeze safe: never auto-skipWaiting during playback)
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
  // Only handle same-origin requests within SW scope; never intercept blob: or external requests
  if (url.origin !== self.location.origin) return;

  // Navigation requests: serve cached index.html / './' offline-first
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

  // Static app-shell assets: cache-first for instant offline startup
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
