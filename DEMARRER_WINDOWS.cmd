@echo off
setlocal
cd /d "%~dp0"
title TORA NEXUS

where node >nul 2>nul
if errorlevel 1 (
  echo [TORA NEXUS] Node.js is not installed or is not available in PATH.
  echo Install Node.js 20 or newer, then open this file again.
  pause
  exit /b 1
)

if not exist ".env" (
  echo [TORA NEXUS] The .env file is missing.
  echo Run: copy .env.example .env
  echo Then edit .env and configure APP_ID, APP_SECRET and DATABASE_URL.
  pause
  exit /b 1
)

if not exist "dist\boot.js" (
  echo [TORA NEXUS] The production build is missing.
  echo Run: npm ci
  echo Then run: npm run build
  pause
  exit /b 1
)

set "NODE_ENV=production"
if not defined PORT set "PORT=3000"
echo [TORA NEXUS] Starting on http://localhost:%PORT%
echo Keep this window open. Press Ctrl+C to stop the server.
node dist\boot.js

if errorlevel 1 (
  echo.
  echo [TORA NEXUS] The server stopped with an error.
  echo Check .env, MySQL and the messages above.
)
pause
endlocal
