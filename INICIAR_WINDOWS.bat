@echo off
cd /d "%~dp0"
python -m pip install -r requirements.txt
if errorlevel 1 (pause & exit /b 1)
echo Abre http://localhost:8000 en tu navegador.
python server.py
pause
