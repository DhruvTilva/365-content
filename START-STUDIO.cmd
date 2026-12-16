@echo off
setlocal
cd /d "%~dp0"
set "npm_config_cache=%CD%\.npm"
where node >nul 2>&1 || goto missing
if not exist "node_modules\.bin\vite.cmd" goto install
if not exist "node_modules\@fontsource\dm-sans\files\dm-sans-latin-700-normal.woff" goto install
goto setup
:install
 call npm ci || goto failed
:setup
if not exist "data\.series-voices-v4" (
 call npm run setup || goto failed
 echo ready>data\.series-voices-v4
)
if not exist "data\.notes-build-v15" (
 call npm run build || goto failed
 echo ready>data\.notes-build-v15
)
if not exist "dist\index.html" (
 call npm run build || goto failed
)
set "PORT=3650"
powershell.exe -NoProfile -File "%~dp0tools\prepare-studio.ps1"
if "%errorlevel%"=="2" (
 start "" "http://127.0.0.1:3650"
 exit /b 0
)
if errorlevel 1 goto failed
node server.mjs --open
if errorlevel 1 goto failed
exit /b 0
:missing
echo Install Node.js 22.23 or newer and uv first.
:failed
echo See README.md for setup and troubleshooting.
pause
exit /b 1
