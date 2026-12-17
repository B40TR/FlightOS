# Prompt Template for External AI Game Developers

Copy and paste the prompt below to **Claude Code**, **Gemini Anti-Gravity**, **Google Playground**, or any coding agent along with your game idea:

---

```text
Build a 100% offline-first HTML5 game compatible with FlightOS (iPhone Safari PWA).

STRICT TECHNICAL REQUIREMENTS:
1. Place `game.json` at the project root conforming to FlightOS Manifest Schema v1:
   {
     "schemaVersion": 1,
     "id": "<lowercase-slug>",
     "name": "<Game Name>",
     "version": "1.0.0",
     "description": "<Short description>",
     "entry": "index.html",
     "icon": "icon.png",
     "cover": "cover.png",
     "orientation": "portrait" | "landscape" | "any",
     "engine": "canvas2d" | "webgl" | "threejs" | "phaser" | "pixijs" | "html",
     "offline": true,
     "sdkVersion": 1,
     "saveVersion": 1,
     "recommendedFPS": 30
   }
2. Include `flightos-sdk.js` locally (`<script src="./flightos-sdk.js"></script>`).
3. Use `await FlightOS.ready()`, `await FlightOS.save('auto', state)`, `await FlightOS.load('auto')`, `FlightOS.onPause(...)`, and `FlightOS.onResume(...)`. Do NOT rely on `localStorage` for saves inside FlightOS.
4. ZERO external network dependencies: bundle all JS, CSS, fonts, images, and audio locally using relative paths (`./...`). Never use Google Fonts or remote CDNs.
5. Touch-first iPhone UI: `touch-action: none`, `user-select: none`, buttons >= 44x44px, `devicePixelRatio` capped at 2, battery-friendly 30 FPS option, unlock Web Audio on first touch.
6. Pause animation loops and audio when `FlightOS.onPause` fires or `document.hidden` becomes true.
7. Do not register a Service Worker and do not access `window.parent.document`.

GAMEPLAY SPECIFICATION:
<Insert your gameplay idea here>
```
