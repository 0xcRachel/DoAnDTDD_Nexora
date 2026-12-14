@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup.ps1" %*
set "code=%errorlevel%"
if not "%code%"=="0" (
  echo.
  echo Cai dat that bai ^(ma %code%^). Xem thong bao ben tren.
  pause
)
exit /b %code%
