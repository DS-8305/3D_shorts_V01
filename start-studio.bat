@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0" || exit /b 1
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Node.js 22.23.2+ is required for local video export. See docs\windows.md.
  echo Open preview\3D_shorts_V01.html for offline editing.
  if not defined STUDIO_NO_OPEN start "" "%~dp0preview\3D_shorts_V01.html"
  if not defined STUDIO_NO_OPEN pause
  exit /b 1
)
node tools\doctor.mjs --launch
if errorlevel 1 (
  echo See docs\windows.md for help.
  if not defined STUDIO_NO_OPEN pause
  exit /b 1
)
exit /b 0
