export interface SwStatus {
  supported: boolean;
  registered: boolean;
  controlled: boolean;
  waitingUpdate: boolean;
  scope: string | null;
  cacheReady: boolean;
  cachedCount: number;
  expectedCount: number;
  cacheName: string | null;
  missingAssets: string[];
  error: string | null;
}

let activeRegistration: ServiceWorkerRegistration | null = null;

export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
    activeRegistration = reg;
    return reg;
  } catch (err) {
    console.error('[FlightOS SW] Registration failed:', err);
    return null;
  }
}

export async function applyWaitingUpdate(): Promise<boolean> {
  if (!activeRegistration?.waiting) return false;
  activeRegistration.waiting.postMessage({ type: 'FLIGHTOS_SKIP_WAITING' });
  return true;
}

export async function inspectServiceWorkerAndCache(): Promise<SwStatus> {
  const status: SwStatus = {
    supported: 'serviceWorker' in navigator,
    registered: false,
    controlled: Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller),
    waitingUpdate: false,
    scope: null,
    cacheReady: false,
    cachedCount: 0,
    expectedCount: 0,
    cacheName: null,
    missingAssets: [],
    error: null,
  };

  if (!status.supported) {
    status.error = 'Service Worker API not supported in this browser.';
    return status;
  }

  try {
    const reg = activeRegistration || (await navigator.serviceWorker.getRegistration('./'));
    if (reg) {
      activeRegistration = reg;
      status.registered = Boolean(reg.active || reg.installing || reg.waiting);
      status.waitingUpdate = Boolean(reg.waiting);
      status.scope = reg.scope;
    }

    if ('caches' in window) {
      const keys = await caches.keys();
      const shellKeys = keys.filter((k) => k.startsWith('flightos-shell-')).sort();
      const latestKey = shellKeys[shellKeys.length - 1] ?? null;
      status.cacheName = latestKey;

      if (latestKey) {
        const cache = await caches.open(latestKey);
        const cachedReqs = await cache.keys();
        status.cachedCount = cachedReqs.length;

        // Verify against precache-manifest.json if present in cache
        const manifestUrl = new URL('./precache-manifest.json', window.location.href);
        const manifestResp = await cache.match(manifestUrl);
        if (manifestResp) {
          const manifest = (await manifestResp.json()) as {
            cacheVersion: string;
            assets: string[];
          };
          status.expectedCount = manifest.assets.length;
          const missing: string[] = [];
          const base = reg?.scope ?? new URL('./', window.location.href).href;
          for (const asset of manifest.assets) {
            const target = new URL(asset, base);
            const match = await cache.match(target);
            if (!match) missing.push(asset);
          }
          status.missingAssets = missing;
          status.cacheReady = missing.length === 0 && manifest.assets.length > 0;
        } else {
          // Dev mode (vite dev) doesn't emit precache-manifest.json
          status.cacheReady = status.cachedCount > 0;
        }
      }
    }
  } catch (err) {
    status.error = err instanceof Error ? err.message : String(err);
  }

  return status;
}
