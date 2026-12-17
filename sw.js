/* FlightOS Service Worker — Offline Application Shell (No Media Caching) */
const CACHE_NAME = "flightos-shell-v0.1.0-mxqz3fdc";
const PRECACHE_ASSETS = [
  "./",
  "./assets/be-vietnam-pro-latin-400-normal-PpnXBOrz.woff2",
  "./assets/be-vietnam-pro-latin-400-normal-bXgqVju9.woff",
  "./assets/be-vietnam-pro-latin-600-normal-5IO4e7bK.woff",
  "./assets/be-vietnam-pro-latin-600-normal-BZDkUTrt.woff2",
  "./assets/be-vietnam-pro-latin-700-normal-C2EtzaOi.woff",
  "./assets/be-vietnam-pro-latin-700-normal-DlW1Zbsh.woff2",
  "./assets/be-vietnam-pro-latin-800-normal-BpHZASpI.woff2",
  "./assets/be-vietnam-pro-latin-800-normal-Cwp5p0gU.woff",
  "./assets/be-vietnam-pro-latin-ext-400-normal-CiZNW1ec.woff2",
  "./assets/be-vietnam-pro-latin-ext-400-normal-DYBYyMQr.woff",
  "./assets/be-vietnam-pro-latin-ext-600-normal-BNd8euf0.woff2",
  "./assets/be-vietnam-pro-latin-ext-600-normal-BeUwKxhG.woff",
  "./assets/be-vietnam-pro-latin-ext-700-normal-4Hjo2OtD.woff",
  "./assets/be-vietnam-pro-latin-ext-700-normal-C8_gqRu2.woff2",
  "./assets/be-vietnam-pro-latin-ext-800-normal-BvOXQlBN.woff",
  "./assets/be-vietnam-pro-latin-ext-800-normal-GEpNgheG.woff2",
  "./assets/be-vietnam-pro-vietnamese-400-normal-BuGn0gnm.woff",
  "./assets/be-vietnam-pro-vietnamese-400-normal-CRcqvyg1.woff2",
  "./assets/be-vietnam-pro-vietnamese-600-normal-DkpCIyan.woff",
  "./assets/be-vietnam-pro-vietnamese-600-normal-nyU-ZL2p.woff2",
  "./assets/be-vietnam-pro-vietnamese-700-normal-By_5yT39.woff",
  "./assets/be-vietnam-pro-vietnamese-700-normal-Csr0PCuG.woff2",
  "./assets/be-vietnam-pro-vietnamese-800-normal-CA0HL1e4.woff",
  "./assets/be-vietnam-pro-vietnamese-800-normal-D4LFh2W4.woff2",
  "./assets/index-Cp1S3smF.js",
  "./assets/index-ImVKGw4t.css",
  "./assets/jetbrains-mono-cyrillic-500-normal-DJqRU3vO.woff",
  "./assets/jetbrains-mono-cyrillic-500-normal-DmUKJPL_.woff2",
  "./assets/jetbrains-mono-cyrillic-700-normal-BWTpRfYl.woff2",
  "./assets/jetbrains-mono-cyrillic-700-normal-CEoEElIJ.woff",
  "./assets/jetbrains-mono-greek-500-normal-D7SFKleX.woff",
  "./assets/jetbrains-mono-greek-500-normal-JpySY46c.woff2",
  "./assets/jetbrains-mono-greek-700-normal-C6CZE3T8.woff2",
  "./assets/jetbrains-mono-greek-700-normal-DEigVDxa.woff",
  "./assets/jetbrains-mono-latin-500-normal-BWZEU5yA.woff2",
  "./assets/jetbrains-mono-latin-500-normal-CJOVTJB7.woff",
  "./assets/jetbrains-mono-latin-700-normal-BYuf6tUa.woff2",
  "./assets/jetbrains-mono-latin-700-normal-D3wTyLJW.woff",
  "./assets/jetbrains-mono-latin-ext-500-normal-Cut-4mMH.woff2",
  "./assets/jetbrains-mono-latin-ext-500-normal-ckzbgY84.woff",
  "./assets/jetbrains-mono-latin-ext-700-normal-CZipNAKV.woff2",
  "./assets/jetbrains-mono-latin-ext-700-normal-CxPITLHs.woff",
  "./assets/jetbrains-mono-vietnamese-500-normal-DNRqzVM1.woff",
  "./assets/jetbrains-mono-vietnamese-700-normal-BDLVIk2r.woff",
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
