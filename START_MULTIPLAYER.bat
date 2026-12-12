@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js 22 or newer is required. Install it, then run this file again.
  echo https://nodejs.org/
  pause
  exit /b 1
)

node -e "if (Number(process.versions.node.split('.')[0]) < 22) process.exit(1)"
if errorlevel 1 (
  echo This game needs Node.js 22 or newer. Update Node.js, then run this file again.
  pause
  exit /b 1
)

if not exist "node_modules\ws" (
  echo Installing the game server dependencies...
  call npm ci
  if errorlevel 1 goto failed
)

set PORT=8787
echo Starting SlashMate. Keep this window open while playing.
call npm start
echo.
echo The server has stopped.
pause
exit /b 0

:failed
echo Dependency installation failed. Check your internet connection and try again.
pause
exit /b 1
