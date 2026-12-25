# Instala la sincronizacion del reloj: entorno de Python, inicio de sesion y tarea programada.
$ErrorActionPreference = 'Stop'
$dir = Join-Path $HOME '.life-planner-garmin'
New-Item -ItemType Directory -Force $dir | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'sync.py'), (Join-Path $PSScriptRoot 'requirements.txt') $dir -Force

$py = Get-Command py -ErrorAction SilentlyContinue
if (-not $py) { Write-Host 'Falta Python 3.12 o superior: instalalo desde https://www.python.org/downloads/ y vuelve a ejecutar esto.'; exit 1 }
& py -3 -c "import sys; sys.exit(sys.version_info < (3, 12))"
if ($LASTEXITCODE) { Write-Host 'Tu Python es antiguo: hace falta 3.12 o superior.'; exit 1 }

& py -3 -m venv (Join-Path $dir 'venv')
$venv = Join-Path $dir 'venv\Scripts'
& "$venv\python.exe" -m pip install --quiet -r (Join-Path $dir 'requirements.txt')
if ($LASTEXITCODE) { Write-Host 'No se han podido instalar las dependencias.'; exit 1 }

& "$venv\python.exe" (Join-Path $dir 'sync.py') --configurar
if ($LASTEXITCODE) { Write-Host 'La primera sincronizacion ha fallado. Copia el error y vuelve a ejecutar esto.'; exit 1 }

# Al iniciar sesion y, con el PC encendido, cada 3 horas
$action = New-ScheduledTaskAction -Execute "$venv\pythonw.exe" -Argument "`"$dir\sync.py`""
$triggers = @(
  (New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"),
  (New-ScheduledTaskTrigger -Once -At (Get-Date).AddHours(3) -RepetitionInterval (New-TimeSpan -Hours 3))
)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'Life Planner - Garmin' -Action $action -Trigger $triggers -Settings $settings -Force | Out-Null
Write-Host 'Listo. El reloj se sincronizara solo.'
