@echo off
title Wachemo University Accommodation & Property Management System
echo =========================================================================
echo    WACHEMO UNIVERSITY (ዋቸሞ ዩኒቨርሲቲ)
echo    AI-Powered Accommodation & Property Management System
echo =========================================================================
echo.

:: Add portable nodejs to PATH if present
set "PATH=%LOCALAPPDATA%\Programs\nodejs;%PATH%"

echo [1/3] Starting Python ML Engine (Port 8000)...
if exist "%~dp0ai_engine\.venv\Scripts\python.exe" start "Wachemo Python ML" cmd /k "cd /d %~dp0ai_engine && .venv\Scripts\python.exe main.py"

echo [2/3] Starting Backend API Server (Port 5000)...
start "Wachemo Backend API" cmd /k "cd /d %~dp0backend && node dist/server.js"

echo [3/3] Starting Frontend Web Interface (Port 3000)...
start "Wachemo Frontend Web" cmd /k "cd /d %~dp0frontend && npm run dev"

echo.
echo =========================================================================
echo System is launching!
echo Frontend Portal: http://localhost:3000
echo Backend API:     http://localhost:5000
echo Python ML API:   http://localhost:8000
echo =========================================================================
echo.
timeout /t 3 >nul
start http://localhost:3000
