@echo off
setlocal
cd /d "%~dp0"
set "PORT=4173"

where py >nul 2>nul
if %errorlevel%==0 (
  set "PY=py -3"
) else (
  where python >nul 2>nul
  if %errorlevel%==0 (
    set "PY=python"
  ) else (
    echo Python 3 is required to start CHRONOS locally.
    echo Install it from https://www.python.org/downloads/ and try again.
    pause
    exit /b 1
  )
)

start "CHRONOS local server" /min cmd /c "%PY% -m http.server %PORT%"
timeout /t 2 /nobreak >nul
set "URL=http://127.0.0.1:%PORT%/"
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app=%URL%
) else if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app=%URL%
) else (
  start "" "%URL%"
)
echo CHRONOS is running at %URL%
echo Keep the server window open while using it.
