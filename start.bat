@echo off
echo Starting GradeMyWrite...
echo.

start "GradeMyWrite Backend" cmd /k "cd /d %~dp0backend && npm install && npm run dev"
timeout /t 3 /nobreak >nul
start "GradeMyWrite Frontend" cmd /k "cd /d %~dp0frontend && npm install && npm run dev"

echo.
echo Backend:  http://localhost:3001
echo Frontend: http://localhost:5173
echo.
echo Both windows are starting. Open http://localhost:5173 in your browser.
pause
