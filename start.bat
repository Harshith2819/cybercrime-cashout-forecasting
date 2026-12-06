@echo off
title SentinelLab – Starting...
echo.
echo  ============================================
echo   SentinelLab – Cybercrime Cashout Forecast
echo  ============================================
echo.
echo  [1/1] Checking npm...
where npm    >nul 2>&1 || (echo  ERROR: npm not found. Install Node.js from nodejs.org. & pause & exit /b 1)

echo  Starting Vite website with bundled project CSV data...
echo.
echo  Web  →  http://localhost:5173
echo.
echo  Press Ctrl+C to stop the website.
echo.

cd /d "%~dp0"
npm run dev
pause

