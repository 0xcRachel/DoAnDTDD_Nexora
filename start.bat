@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\dev.ps1" %*
set "code=%errorlevel%"
if not "%code%"=="0" (
  echo.
  echo Khoi dong that bai ^(ma %code%^). Xem thu muc logs\ hoac chay setup.bat.
  pause
)
exit /b %code%
