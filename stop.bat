@echo off
setlocal
powershell.exe -NoLogo -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\watchdog.ps1" -Stop %*
set "code=%errorlevel%"
if not "%code%"=="0" (
  echo.
  echo Khong dung duoc NEXORA ^(ma %code%^). Kiem tra logs\runtime.json va cac tien trinh dang giu cong 8000/8080/5173.
  pause
)
exit /b %code%
