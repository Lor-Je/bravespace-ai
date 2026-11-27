@echo off
setlocal
title BraveSpace AI - Backend
cls
for /f "tokens=5" %%p in ('netstat -aon ^| findstr ":8000" ^| findstr "LISTENING"') do taskkill /f /pid %%p >nul 2>&1
echo Starting FastAPI Backend on http://127.0.0.1:8000 ...
cd /d "%~dp0backend"
py run.py
pause
