# FlightOS — Personal Offline Entertainment System

Offline-first personal video platform for **iPhone (PWA)** and **Windows (Desktop Companion)**.
Designed for long flights: no App Store, no IPA signing, no cloud backend, no external CDNs, and zero network dependency during offline playback.

## Repository Structure

- `apps/mobile/` — Installable offline-first iPhone PWA (TypeScript + Vite + Service Worker + OPFS/IndexedDB + YouTube-inspired gesture player).
- `apps/desktop/` — Lightweight Python Windows companion (yt-dlp downloader, FFprobe/FFmpeg smart media preparation, USB export, and local Wi-Fi HTTP transfer server with QR code).
- `scripts/deploy-gh-pages.ps1` — Builds `apps/mobile` and deploys `dist/` to the `gh-pages` branch.
- `SETUP_FLIGHTOS.bat` — Installs/updates `yt-dlp`, `segno`, and `FFmpeg` (via `winget`) and creates `FlightOS Media/`.
- `START_FLIGHTOS.bat` — Launches FlightOS Desktop at `http://127.0.0.1:8765/`.
- `docs/TRANSFER_GUIDE.md` — Wi-Fi HTTP, Windows SMB, and USB (Apple Devices / VLC) transfer instructions.

## Quick Start

### 1. Mobile PWA (iPhone)
- Live URL: `https://b40tr.github.io/FlightOS/`
- Open in iPhone **Safari** → **Share → Add to Home Screen** → launch from the Home Screen icon.

### 2. Desktop Companion (Windows)
1. Run `SETUP_FLIGHTOS.bat` once.
2. Run `START_FLIGHTOS.bat` to open the downloader, smart iPhone preparer, and local Wi-Fi transfer server.

## Build & Test Commands

```powershell
# Mobile typecheck, unit tests, and production build
cd apps\mobile
npm run typecheck
npm test
npm run build

# Desktop unit tests
$env:PYTHONPATH = "$PWD\apps\desktop"
python -m unittest discover -s apps\desktop\tests -v

# Redeploy mobile PWA to GitHub Pages
.\scripts\deploy-gh-pages.ps1
```
