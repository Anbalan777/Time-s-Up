@echo off
setlocal
set "DESK=%~dp0desktop"
cd /d "%DESK%" || (echo desktop folder not found next to this file & pause & exit /b 1)

rem Electron's installer silently does nothing when this is set - clear it
set "ELECTRON_SKIP_BINARY_DOWNLOAD="
set "npm_config_ignore_scripts="

if exist "node" del /f /q "node"
if exist "electron@31.7.7" del /f /q "electron@31.7.7"

if not exist node_modules\electron\install.js (
  echo Installing packages...
  call npm install
)

echo Step 1: official installer...
call node node_modules\electron\install.js
if exist node_modules\electron\dist\electron.exe goto ok

echo Step 2: installer via mirror...
set "ELECTRON_MIRROR=https://npmmirror.com/mirrors/electron/"
call node node_modules\electron\install.js
set "ELECTRON_MIRROR="
if exist node_modules\electron\dist\electron.exe goto ok

echo Step 3: direct download from GitHub...
set "ARCH=x64"
if /i "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
set "ZIP=%TEMP%\electron-v31.7.7-win32-%ARCH%.zip"
powershell -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -UseBasicParsing 'https://github.com/electron/electron/releases/download/v31.7.7/electron-v31.7.7-win32-%ARCH%.zip' -OutFile '%ZIP%'; Expand-Archive -Force '%ZIP%' '%DESK%\node_modules\electron\dist'; Remove-Item '%ZIP%'"
if exist node_modules\electron\dist\electron.exe (
  <nul set /p ="electron.exe" > node_modules\electron\path.txt
  goto ok
)

echo.
echo FAILED: electron.exe is still missing. Copy ALL the text above and send it to me.
pause
exit /b 1

:ok
echo.
echo SUCCESS: electron.exe is in place. Now run run-all.bat
pause
