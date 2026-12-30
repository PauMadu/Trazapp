@echo off
rem Doble clic para sincronizar el reloj ahora. Requiere haber ejecutado instalar.bat una vez.
set "DIR=%USERPROFILE%\.life-planner-garmin"
if not exist "%DIR%\venv\Scripts\python.exe" (echo Primero ejecuta instalar.bat. & pause & exit /b 1)
copy /y "%~dp0sync.py" "%DIR%\" >nul
echo Sincronizando, puede tardar un minuto...
"%DIR%\venv\Scripts\python.exe" "%DIR%\sync.py"
if errorlevel 1 (echo. & echo HA FALLADO. Haz una captura de esta ventana.) else (echo. & echo HECHO. Recarga la web.)
echo.
echo --- Ultimas sincronizaciones ---
powershell -NoProfile -Command "Get-Content -Tail 15 -Encoding UTF8 \"$env:USERPROFILE\.life-planner-garmin\sync.log\""
pause
