import { defineConfig, type Plugin } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Deterministic offline precache Service Worker generator.
 * Scans the built `dist/` folder and injects every emitted app-shell asset
 * into `dist/sw.js` with relative `./` paths so GitHub Pages subpaths
 * (e.g., /FlightOS/) and root paths both precache 100% offline.
 */
function flightOsSwPlugin(): Plugin {
  let outDir = 'dist';
  return {
    name: 'flightos-sw-precache',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swTemplatePath = path.resolve(outDir, '..', 'src', 'sw', 'sw-template.js');
      if (!fs.existsSync(swTemplatePath)) {
        throw new Error(`Missing SW template at ${swTemplatePath}`);
      }

      const files: string[] = [];
      function walk(dir: string) {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            walk(full);
          } else {
            const rel = path.relative(outDir, full).replace(/\\/g, '/');
            if (rel === 'sw.js' || rel.endsWith('.map')) continue;
            files.push('./' + rel);
          }
        }
      }
      walk(outDir);

      // Always include './' navigation entry and precache manifest itself
      const precacheAssets = Array.from(
        new Set(['./', './precache-manifest.json', ...files])
      ).sort();
      const cacheVersion = `flightos-shell-v0.1.0-${Date.now().toString(36)}`;

      const template = fs.readFileSync(swTemplatePath, 'utf8');
      const output = template
        .replace('__CACHE_NAME__', JSON.stringify(cacheVersion))
        .replace('__PRECACHE_ASSETS__', JSON.stringify(precacheAssets, null, 2));

      fs.writeFileSync(path.join(outDir, 'sw.js'), output, 'utf8');
      // Also write a tiny manifest JSON for runtime cache verification
      fs.writeFileSync(
        path.join(outDir, 'precache-manifest.json'),
        JSON.stringify({ cacheVersion, assets: precacheAssets }, null, 2),
        'utf8'
      );
    },
  };
}

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    sourcemap: false,
    outDir: 'dist',
    emptyOutDir: true,
  },
  worker: {
    format: 'es',
  },
  plugins: [flightOsSwPlugin()],
});
