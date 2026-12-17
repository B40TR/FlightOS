# FlightOS Game Development Standard (v1)

## 1. Core Principles
- **100% Offline**: Games must run with Airplane Mode enabled. Zero CDN scripts, zero Google Fonts, zero remote API calls, zero analytics, zero backend servers (no Node.js/Python server at runtime).
- **Relative Paths Only**: All HTML/CSS/JS/image/audio/font/WASM references must use relative paths (`./assets/hero.png`, `./js/main.js`). Never use root-absolute paths (`/assets/...`).
- **Sandboxed Runtime**: Games execute inside an isolated `<iframe sandbox="allow-scripts allow-pointer-lock">` served via FlightOS's local Service Worker virtual filesystem. Do not attempt to access `window.parent.document`, host `localStorage`, or register a custom Service Worker.

## 2. Package Structure (`.flightgame` = ZIP)
```
MyGame/
  game.json        (required manifest at root)
  index.html       (entry point)
  flightos-sdk.js  (copied from this kit)
  icon.png         (optional square icon, recommended 256x256)
  cover.webp       (optional 16:9 cover)
  assets/          (images, audio, textures, models, fonts)
  js/
  css/
```
Limits enforced during installation:
- Max 2,000 files, max 256 MB uncompressed total.
- No `..` path traversal, no leading `/`, no duplicate paths.

## 3. Supported Technologies
- Vanilla JS / TypeScript (compiled to ES2020+ static files)
- HTML5 Canvas 2D, WebGL 1/2, Three.js, Phaser, PixiJS, Vite/React static builds (`base: './'`)
- WebAssembly (`.wasm`) loaded via relative `fetch('./...')`
- Audio: Web Audio API or `<audio>` with `.wav`, `.mp3`, `.m4a` (note: iOS Safari requires a user touch gesture to unlock `AudioContext`).

## 4. iPhone Touch & Battery Guidelines
- Respect `env(safe-area-inset-*)` and `100dvh`.
- Prevent accidental scroll/zoom on the playfield (`touch-action: none; user-select: none; -webkit-touch-callout: none;`).
- Touch targets >= 44×44 px.
- Cap `devicePixelRatio` to `Math.min(window.devicePixelRatio || 1, 2)`.
- Target 30 FPS battery-saving mode by default (respect `FlightOS.getSettings().targetFPS`).
- Always pause simulation & audio on `FlightOS.onPause(...)` and `document.visibilitychange`.
- Persist progress via `FlightOS.save('auto', state)` — never rely on `localStorage` inside FlightOS because sandboxed iframes have an opaque origin.

## 5. Validation & Packaging
```bash
python packaging-tool/flightgame_tool.py validate ./MyGame
python packaging-tool/flightgame_tool.py package ./MyGame
```
