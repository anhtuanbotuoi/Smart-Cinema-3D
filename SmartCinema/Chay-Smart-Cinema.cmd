@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Vui long cai Node.js 24 truoc khi mo rap.
  pause
  exit /b 1
)
start "" /b cmd /c "timeout /t 2 /nobreak >nul & start http://127.0.0.1:8000/"
node local.mjs
pause

