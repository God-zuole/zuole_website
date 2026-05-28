@echo off
echo ========================================
echo  Restarting Zuole Blog Server
echo ========================================

echo.
echo [1/4] Stopping backend (port 4000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :4000 ^| findstr LISTENING') do taskkill /PID %%a /F 2>nul
echo     Done.

echo.
echo [2/4] Stopping frontend (port 3000)...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr :3000 ^| findstr LISTENING') do taskkill /PID %%a /F 2>nul
echo     Done.

echo.
echo [3/4] Starting backend...
start "Zuole Backend" cmd /c "npm run dev:server"
echo     Backend starting on http://localhost:4000

echo.
echo [4/4] Starting frontend...
timeout /t 2 /nobreak >nul
start "Zuole Frontend" cmd /c "npm run dev:client"
echo     Frontend starting on http://localhost:3000

echo.
echo ========================================
echo  Both servers started!
echo  Close this window or press Ctrl+C
echo ========================================
pause
