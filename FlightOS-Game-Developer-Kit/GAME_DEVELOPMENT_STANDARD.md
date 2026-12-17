# FlightOS Game Development Standard (v1)

## 1. Core Principles
- **100% Offline**: Games must run with Airplane Mode enabled. Zero CDN scripts, zero Google Fonts, zero remote API calls, zero analytics, zero backend servers (no Node.js/Python server at runtime).
- **Relative Paths Only**: All HTML/CSS/JS/image/audio/font/WASM references must use relative paths (`./assets/hero.png`, `./js/main.js`). Never use root-absolute paths (`/assets/...`).
- **Blob-Based Sandboxed Runtime**: Games execute inside an isolated `<iframe sandbox="allow-scripts allow-pointer-lock">` (opaque `null` origin) loaded via `blob:` URLs with an injected `importmap`, URL shim (`fetch`, `XMLHttpRequest`, `Image`, `Audio`, `Worker`, `FontFace`, `setAttribute`), and strict CSP (`default-src blob: data:`).
  - Do **not** rely on `localStorage` for persistent saves inside FlightOS (opaque origin has no persistent storage) — always use `FlightOS.save()` / `FlightOS.load()`.
  - Do **not** attempt to access `window.parent.document` or register a custom Service Worker.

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
- Max 2,000 files, max 256 MB uncompressed total, max 120× compression ratio (ZIP bomb protection).
- No `..` path traversal, no leading `/`, no duplicate paths.

## 3. Blob-Based Runtime Compatibility Matrix

| Feature / Technology | Status | Notes |
|---|---|---|
| Relative asset paths (`./...`) | **Supported and tested** | Rewritten via `https://game.flightos.invalid/` → `blob:` map |
| CSS (`<link>`, `<style>`, `url()`, `@import`) | **Supported and tested** | Dependency-ordered CSS rewriting |
| ES Modules & static `import`/`export` | **Supported and tested** | Rewritten + mapped via `<script type="importmap">` |
| Static-string `import('./mod.js')` | **Supported and tested** | String literal specifiers are rewritten |
| Dynamic computed `import(expr)` | **Unsupported** | Bundle into static chunks instead |
| Images (`<img>`, `new Image()`, `srcset`, WebGL textures) | **Supported and tested** | Verified in Demo A & Demo B |
| Audio (`new Audio()`, `<audio>`, Web Audio `fetch`) | **Supported and tested** | iOS Safari requires a user touch gesture to unlock audio |
| JSON (`fetch('./data.json')`) | **Supported and tested** | Use `fetch()` rather than JSON import attributes |
| Canvas 2D | **Supported and tested** | Verified in Demo A |
| WebGL 1 / 2 | **Supported and tested** | Verified in Demo B |
| Local Fonts (`@font-face`, `FontFace`) | **Supported but not tested** | CSS `url()` + `FontFace` shimmed; verify on target iPhone |
| GLTF / GLB 3D models | **Supported but not tested** | MIME types mapped + `fetch`/`XHR` shimmed; prefer single-file `.glb` |
| WebAssembly (`.wasm`) | **Supported but not tested** | CSP includes `'wasm-unsafe-eval'`; prefer `fetch` → `arrayBuffer()` → `WebAssembly.instantiate` over `instantiateStreaming` on Safari |
| Web Workers (`new Worker('./w.js')`) | **Requires bundling** | Entry URL is shimmed, but code inside a Worker lacks the host `fetch`/`importmap` shim — bundle worker into a single self-contained file |
| Third-party engines (Three.js, Phaser, PixiJS, Vite/React) | **Requires bundling** | Build with `base: './'`, bundle all deps locally, avoid computed dynamic `import()` |
| External CDNs / Google Fonts / remote APIs | **Unsupported** | Blocked by CSP (`default-src blob: data:`) |
| `localStorage` persistent saves / custom Service Workers | **Unsupported** | Blocked by opaque sandbox origin; use `FlightOS.save/load` |

## 4. iPhone Touch & Battery Guidelines
- Respect `env(safe-area-inset-*)` and `100dvh`.
- Prevent accidental scroll/zoom on the playfield (`touch-action: none; user-select: none; -webkit-touch-callout: none;`).
- Touch targets >= 44×44 px.
- Cap `devicePixelRatio` to `Math.min(window.devicePixelRatio || 1, 2)`.
- Target 30 FPS battery-saving mode by default (respect `FlightOS.getSettings().targetFPS`).
- Always pause simulation & audio on `FlightOS.onPause(...)` and `document.visibilitychange`.
- Note: FlightOS places a small draggable floating control button on top of the game viewport; avoid relying on unmovable critical buttons in the extreme top-right corner.

## 5. Validation & Packaging
```bash
python packaging-tool/flightgame_tool.py validate ./MyGame
python packaging-tool/flightgame_tool.py package ./MyGame
```
