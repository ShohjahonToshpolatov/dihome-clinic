@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -File "%~dp0Start-Clinic.ps1"
pause
