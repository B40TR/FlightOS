@echo off
setlocal
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Python 3 is not installed or not on PATH.
  echo Run SETUP_FLIGHTOS.bat first.
  pause
  exit /b 1
)

set PYTHONPATH=%~dp0apps\desktop
echo Starting FlightOS Desktop at http://127.0.0.1:8765/ ...
python -m flightos_desktop.server
pause
