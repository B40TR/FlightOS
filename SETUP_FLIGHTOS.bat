@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   FlightOS Desktop - Dependency Setup
echo ============================================
echo.

where python >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Python 3 is not installed or not on PATH.
  echo Install Python 3.11+ from https://www.python.org/downloads/
  pause
  exit /b 1
)

echo [1/3] Installing/updating yt-dlp and segno (QR code generator)...
python -m pip install --upgrade yt-dlp segno
if errorlevel 1 (
  echo [WARNING] pip install returned an error. Check your internet connection.
)

echo.
echo [2/3] Checking FFmpeg / FFprobe...
where ffmpeg >nul 2>nul
if errorlevel 1 (
  echo FFmpeg not found on PATH. Attempting install via winget (Gyan.FFmpeg)...
  if exist "%LOCALAPPDATA%\Microsoft\WindowsApps\winget.exe" (
    "%LOCALAPPDATA%\Microsoft\WindowsApps\winget.exe" install --id Gyan.FFmpeg --exact --accept-source-agreements --accept-package-agreements
  ) else (
    echo [INFO] winget not found. Download official FFmpeg from https://www.gyan.dev/ffmpeg/builds/
  )
) else (
  echo FFmpeg is already installed.
)

echo.
echo [3/3] Creating FlightOS Media folders...
mkdir "FlightOS Media\Videos" 2>nul
mkdir "FlightOS Media\Thumbnails" 2>nul
mkdir "FlightOS Media\Subtitles" 2>nul
mkdir "FlightOS Media\Metadata" 2>nul
mkdir "FlightOS Media\Exports" 2>nul

echo.
echo Setup complete! Run START_FLIGHTOS.bat to launch FlightOS Desktop.
pause
