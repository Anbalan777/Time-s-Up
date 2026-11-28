@echo off
set "ROOT=%~dp0"
set "DESK=%ROOT%desktop"
set "ELECTRON=%DESK%\node_modules\electron\dist\electron.exe"
set "PORT=8082"

if not exist "%ROOT%backend\target\locktimer.jar" (
  echo locktimer.jar is missing. Run setup-maven.bat first.
  pause
  exit /b 1
)
if not exist "%ELECTRON%" (
  echo Electron is not installed. Run fix-electron.bat first.
  pause
  exit /b 1
)

rem ---- backend (javaw = no console window) ----
netstat -ano | findstr ":%PORT% " | findstr LISTENING >nul
if errorlevel 1 (
  cd /d "%ROOT%backend"
  start "" javaw -jar target\locktimer.jar
)

rem ---- wait until the backend answers (max 30 s) ----
set /a tries=0
:wait
curl -s -f -o nul http://127.0.0.1:%PORT%/api/timer
if not errorlevel 1 goto ready
set /a tries+=1
if %tries% geq 30 (
  echo The backend did not start on port %PORT%.
  echo Test it by hand:  cd backend ^& java -jar target\locktimer.jar
  pause
  exit /b 1
)
timeout /t 1 >nul
goto wait

:ready
start "" "%ELECTRON%" "%DESK%"
exit /b 0
