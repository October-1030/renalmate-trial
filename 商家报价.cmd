@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
node merchant.mjs
pause
