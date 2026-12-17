# FlightOS Game Developer Kit (v1)

This kit allows any developer or AI coding agent (**Claude Code**, **Gemini Anti-Gravity**, **Google Playground**, etc.) to build an independent offline HTML5 game for **FlightOS** without accessing or modifying the FlightOS repository.

## Contents
- `GAME_DEVELOPMENT_STANDARD.md` — Technical contract, offline rules, touch/performance requirements, and packaging workflow.
- `GAME_MANIFEST_SCHEMA.json` — JSON Schema for `game.json` (`schemaVersion: 1`).
- `SDK_REFERENCE.md` — Complete API reference for `FlightOS` SDK v1.
- `AI_GAME_DEVELOPER_PROMPT.md` — Copy-paste system prompt to give another AI agent along with your game idea.
- `flightos-sdk.js` — Zero-dependency SDK file to copy into your game project.
- `packaging-tool/flightgame_tool.py` — Validator & `.flightgame` packager CLI.
- `example-game/` — **Demo A** (Canvas 2D + touch + local image + local audio + save/load + pause/resume).
- `demo-webgl/` — **Demo B** (WebGL 3D + local JS module + local texture + touch orbit + save/load + pause/resume).

## Quick Packaging
```powershell
python packaging-tool\flightgame_tool.py validate example-game
python packaging-tool\flightgame_tool.py package example-game
```
Import the resulting `.flightgame` file into **FlightOS Desktop → Quản lý Games** or directly into **FlightOS Mobile → Games → Nhập game**.
