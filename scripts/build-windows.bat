@echo off
setlocal
echo ============================================
echo   TikOverlay - Windows EXE Builder
echo ============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [ERROR] Node.js is not installed. Please install Node.js 20+ from https://nodejs.org
  pause
  exit /b 1
)

echo [1/4] Installing project dependencies...
call npm install --legacy-peer-deps
if errorlevel 1 exit /b 1

echo [2/4] Building web dashboard...
call npm run build
if errorlevel 1 exit /b 1

echo [3/4] Building embedded server...
call npm run build:server
if errorlevel 1 exit /b 1

echo [4/4] Packaging Windows EXE (Setup + Portable)...
call npm install --no-save electron electron-builder
if errorlevel 1 exit /b 1
for /f "delims=" %%v in ('node -p "require('./node_modules/electron/package.json').version"') do set ELECTRON_VER=%%v
call npx electron-builder --win --x64 --publish never -c.electronVersion=%ELECTRON_VER%
if errorlevel 1 exit /b 1

echo.
echo [DONE] Your EXE files are ready inside the "release" folder!
start "" release
pause
