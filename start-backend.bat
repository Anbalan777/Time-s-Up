@echo off
set "ROOT=%~dp0"
set "PORT=8082"
where java >nul 2>nul
if errorlevel 1 (
  echo Java was not found. Install Java 17 or newer, then run this again.
  pause
  exit /b 1
)
if not exist "%ROOT%backend\target\locktimer.jar" (
  echo locktimer.jar is missing. Run setup-maven.bat first.
  pause
  exit /b 1
)
netstat -ano | findstr ":%PORT% " | findstr LISTENING >nul
if not errorlevel 1 (
  echo The backend is already running on port %PORT%.
  timeout /t 3 >nul
  exit /b 0
)
cd /d "%ROOT%backend"
start "" javaw -jar target\locktimer.jar
echo Backend started: http://localhost:%PORT%
timeout /t 3 >nul
