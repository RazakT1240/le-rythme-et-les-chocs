@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Le rythme et les chocs - equipe DSR
where python >nul 2>nul
if errorlevel 1 (
  echo Python est introuvable. Installez Python 3.10 ou plus depuis https://www.python.org/downloads/ en cochant "Add python.exe to PATH", puis relancez.
  pause
  exit /b 1
)
python executer.py --installer --tests
pause
