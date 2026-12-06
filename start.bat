@echo off
title SentinelLab – Starting...
echo.
echo  ============================================
echo   SentinelLab – Cybercrime Cashout Forecast
echo  ============================================
echo.
echo  [1/2] Checking Python and npm...
where python >nul 2>&1 || (echo  ERROR: Python not found. Install Python and add it to PATH. & pause & exit /b 1)
where npm    >nul 2>&1 || (echo  ERROR: npm not found. Install Node.js from nodejs.org. & pause & exit /b 1)

echo  [2/2] Starting FastAPI backend + Vite frontend...
echo.
echo  API  →  http://127.0.0.1:8000
echo  Web  →  http://localhost:5173
echo.
echo  Press Ctrl+C to stop both servers.
echo.

cd /d "%~dp0"
npm run dev
pause

