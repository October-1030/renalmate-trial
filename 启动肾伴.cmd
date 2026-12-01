@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Please install Node.js 24 LTS and reopen this file.
  pause
  exit /b 1
)
if not exist "dist\index.html" (
  if not exist "node_modules\vite\package.json" (
    call npm.cmd ci
    if errorlevel 1 goto failed
  )
  call npm.cmd run build
  if errorlevel 1 goto failed
)
node launcher.mjs
if errorlevel 1 goto failed
exit /b 0
:failed
pause
exit /b 1
