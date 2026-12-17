// End-to-end check of the game runtime in a real Chromium.
//
//   npm run build
//   python ../../FlightOS-Game-Developer-Kit/packaging-tool/flightgame_tool.py package <game folder>
//   NODE_PATH=$(npm root -g) node scripts/e2e-games.mjs <pkg1.flightgame> [pkg2.flightgame ...]
//
// Needs Playwright with Chromium installed (npm i -g playwright && npx playwright install chromium).
// Serves dist/ at /FlightOS/ like GitHub Pages, installs each package through the real
// file picker, presses Play, and checks inside the sandboxed iframe that the SDK bridge,
// relative assets, module imports and saves work, online and then in airplane mode.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '..', 'dist');
const packages = process.argv.slice(2).map((p) => path.resolve(p));
if (!packages.length) {
  console.error('Usage: node scripts/e2e-games.mjs <game.flightgame> [...]');
  process.exit(2);
}

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff': 'font/woff', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (!url.pathname.startsWith('/FlightOS/')) { res.writeHead(404); res.end(); return; }
  let rel = decodeURIComponent(url.pathname.slice('/FlightOS/'.length)) || 'index.html';
  const file = path.join(dist, rel);
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/FlightOS/`;

const failures = [];
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`);
  if (!ok) failures.push(name);
}

const browser = await chromium.launch(
  process.env.PLAYWRIGHT_EXECUTABLE_PATH
    ? { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH }
    : undefined
);
const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
const page = await context.newPage();
page.on('dialog', (d) => { console.log('dialog:', d.message()); void d.accept(); });
page.on('console', (m) => { if (process.env.E2E_DEBUG) console.log('console:', m.type(), m.text()); });
page.on('pageerror', (e) => console.log('pageerror:', e.message));

async function openApp() {
  await page.goto(base);
  await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(async () => {
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 });
  });
  await page.click('[data-mode="games"]');
  await page.click('[data-gtab="games"]');
}

async function gameFrame() {
  for (let i = 0; i < 100; i++) {
    const f = page.frames().find((fr) => fr !== page.mainFrame() && fr.url().startsWith('about:srcdoc'));
    if (f) {
      const ok = await f.evaluate(() => Boolean(window.FlightOS) && document.readyState !== 'loading').catch(() => false);
      if (ok) return f;
    }
    await page.waitForTimeout(100);
  }
  for (const fr of page.frames()) {
    console.log('frame:', fr.url(), (await fr.content().catch((e) => String(e))).slice(0, 1500));
  }
  throw new Error('Game iframe never loaded the game');
}

async function exerciseGame(label, gameId) {
  await page.click(`[data-launch-game="${gameId}"]`);
  const frame = await gameFrame();
  const res = await frame.evaluate(async () => {
    const out = {};
    const ready = await window.FlightOS.ready();
    out.hosted = Boolean(ready && ready.hosted);
    out.token = /flightos_token=/.test(location.hash) || Boolean(window.__FLIGHTOS_TOKEN__);
    await window.FlightOS.save('e2e', { n: 42 });
    out.loaded = await window.FlightOS.load('e2e');
    // Relative asset through fetch and through the Image src setter
    const icon = await fetch('./icon.png');
    out.fetchOk = icon.ok && (await icon.blob()).size > 0;
    out.imgOk = await new Promise((r) => { const im = new Image(); im.onload = () => r(im.naturalWidth > 0); im.onerror = () => r(false); im.src = './icon.png'; });
    // Network must stay blocked
    out.networkBlocked = await fetch('https://example.com/').then(() => false, () => true);
    out.parentBlocked = (() => { try { return !window.parent.document; } catch { return true; } })();
    out.scriptsOk = [...document.scripts].filter((s) => s.src).every((s) => s.src.startsWith('blob:'));
    return out;
  });
  check(`${label}: SDK bridge ready (hosted)`, res.hosted && res.token);
  check(`${label}: save/load through host`, res.loaded && res.loaded.n === 42, JSON.stringify(res.loaded));
  check(`${label}: relative fetch() of package file`, res.fetchOk);
  check(`${label}: relative Image.src of package file`, res.imgOk);
  check(`${label}: external network blocked`, res.networkBlocked);
  check(`${label}: cannot reach app document`, res.parentBlocked);
  check(`${label}: <script src> served from blob:`, res.scriptsOk);
  return frame;
}

try {
  await openApp();
  const ids = [];
  for (const pkg of packages) {
    await page.setInputFiles('#file-input-game', pkg);
    const id = await page.waitForFunction((known) => {
      const btn = [...document.querySelectorAll('[data-launch-game]')].find((b) => !known.includes(b.dataset.launchGame));
      return btn ? btn.dataset.launchGame : null;
    }, ids, { timeout: 15000 }).then((h) => h.jsonValue());
    ids.push(id);
    check(`installed ${path.basename(pkg)}`, Boolean(id), id);
  }

  for (const offline of [false, true]) {
    if (offline) {
      await context.setOffline(true);
      await page.reload();
      await page.click('[data-mode="games"]');
      await page.click('[data-gtab="games"]');
    }
    for (const id of ids) {
      const label = `${id}${offline ? ' [offline]' : ''}`;
      const frame = await exerciseGame(label, id);
      if (id === 'demo-webgl') {
        const mod = await frame.evaluate(() => import('./js/math3d.js').then((m) => typeof m.mat4Perspective, (e) => String(e)));
        check(`${label}: ES module relative import`, mod === 'function', mod);
      }
      if (id === 'demo-canvas2d') {
        await frame.click('#btn-save'); // floating control button no longer covers top-left HUD
        await frame.waitForFunction(() => document.getElementById('status').textContent === 'Saved', null, { timeout: 5000 }).catch(() => {});
        check(`${label}: game's own Save button`, (await frame.textContent('#status')) === 'Saved');
      }
      await page.click('#gr-fab-btn');
      await page.click('#gr-btn-exit');
      await page.waitForFunction(() => !document.querySelector('.gr-iframe'));
    }
  }
} catch (err) {
  console.error(err);
  failures.push(String(err));
} finally {
  await browser.close();
  server.close();
}

console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nAll checks passed');
process.exit(failures.length ? 1 : 0);
