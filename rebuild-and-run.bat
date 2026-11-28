@echo off
setlocal
set "ROOT=%~dp0"
set "MVN=%ROOT%tools\apache-maven-3.9.9\bin\mvn.cmd"
set "STATIC=%ROOT%backend\src\main\resources\static"

rem If widget.html was dropped next to this file, install it into the project
if exist "%ROOT%widget.html" copy /y "%ROOT%widget.html" "%STATIC%\widget.html" >nul && echo Installed new widget.html

if not exist "%MVN%" (
  echo Maven not found. Run setup-maven.bat once first.
  pause
  exit /b 1
)

echo Stopping the old backend and desktop app...
taskkill /f /im javaw.exe >nul 2>nul
taskkill /f /im electron.exe >nul 2>nul
timeout /t 2 >nul

echo Rebuilding the backend jar...
call "%MVN%" -q -f "%ROOT%backend\pom.xml" clean package
if errorlevel 1 (
  echo Build failed - see the messages above.
  pause
  exit /b 1
)

echo Starting the app...
call "%ROOT%run-all.bat"
