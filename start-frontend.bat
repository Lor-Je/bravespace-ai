@echo off
setlocal
title BraveSpace AI - Frontend
cls
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":5173" ^| findstr "LISTENING"') do taskkill /f /pid %%p >nul 2>&1
echo Starting Vite Frontend on http://localhost:5173 ...
cd /d "%~dp0frontend"
npm run dev
pause
