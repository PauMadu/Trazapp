@echo off
rem Doble clic para preparar la sincronizacion en la nube. Requiere haber ejecutado instalar.bat una vez.
set "DIR=%USERPROFILE%\.life-planner-garmin"
if not exist "%DIR%\venv\Scripts\python.exe" (echo Primero ejecuta instalar.bat. & pause & exit /b 1)
copy /y "%~dp0sync.py" "%DIR%\" >nul
"%DIR%\venv\Scripts\python.exe" "%DIR%\sync.py" --nube
pause
