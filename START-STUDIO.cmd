@echo off
setlocal
cd /d "%~dp0"
set "npm_config_cache=%CD%\.npm"
where node >nul 2>&1 || goto missing
if not exist "node_modules\.bin\vite.cmd" (
 call npm ci || goto failed
)
if not exist "data\.voice-studio-v2" (
 call npm run setup || goto failed
 call npm run build || goto failed
 echo ready>data\.voice-studio-v2
)
if not exist "dist\index.html" (
 call npm run build || goto failed
)
curl.exe -fsS http://127.0.0.1:3650/api/state >nul 2>&1 && (
 start "" "http://127.0.0.1:3650"
 exit /b 0
)
node server.mjs --open
if errorlevel 1 goto failed
exit /b 0
:missing
echo Install Node.js 22.23 or newer and uv first.
:failed
echo See README.md for setup and troubleshooting.
pause
exit /b 1
