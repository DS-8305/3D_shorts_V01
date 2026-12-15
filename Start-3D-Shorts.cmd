@echo off
setlocal
cd /d "%~dp0"
if not exist node_modules (
  call npm.cmd ci
  if errorlevel 1 goto failed
)
call npm.cmd start
if not errorlevel 1 exit /b 0
:failed
echo Check Node.js, npm and the project installation.
pause
exit /b 1
