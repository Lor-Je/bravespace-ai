@echo off
setlocal
title BraveSpace AI - System Launcher
cls

echo ====================================================================
echo                   BraveSpace AI - System Launcher
echo ====================================================================
echo.

rem Free up ports 8000 and 5173 if currently occupied
for /f "tokens=5" %%p in ('netstat -aon ^| findstr /r ":8000.*LISTENING :5173.*LISTENING"') do taskkill /f /pid %%p >nul 2>&1

echo [1/2] Starting FastAPI Backend on http://127.0.0.1:8000 ...
start "BraveSpace AI - Backend" cmd /k "cd /d "%~dp0backend" && py run.py"

rem Brief delay before starting frontend
ping 127.0.0.1 -n 3 >nul

echo [2/2] Starting Vite Frontend on http://localhost:5173 ...
start "BraveSpace AI - Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo.
echo ====================================================================
echo  Servers are starting in separate windows:
echo    - Frontend Portal : http://localhost:5173
echo    - Backend API Docs: http://127.0.0.1:8000/docs
echo ====================================================================
echo.

rem Brief delay then open browser
ping 127.0.0.1 -n 3 >nul
echo Opening http://localhost:5173 in your default browser...
start http://localhost:5173

echo.
echo You can close this launcher window (the two server windows will stay open).
pause
