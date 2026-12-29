# Instala la sincronizacion del reloj: entorno de Python, inicio de sesion y tarea programada.
$ErrorActionPreference = 'Stop'
$dir = Join-Path $HOME '.life-planner-garmin'
New-Item -ItemType Directory -Force $dir | Out-Null
Copy-Item (Join-Path $PSScriptRoot 'sync.py'), (Join-Path $PSScriptRoot 'requirements.txt') $dir -Force

# Usa el Python que haya (3.12 o superior) y, si no hay, lo instala con winget
$python = $null
if (Get-Command py -ErrorAction SilentlyContinue) {
  $found = & py -3 -c "import sys; print(sys.executable if sys.version_info >= (3, 12) else '')"
  if ($found) { $python = $found }
}
if (-not $python) {
  Write-Host 'Instalando Python 3.12 (puede tardar unos minutos)...'
  # Instalador oficial de python.org (no todos los Windows traen winget)
  $setup = Join-Path $env:TEMP 'python-setup.exe'
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  $ProgressPreference = 'SilentlyContinue'
  Invoke-WebRequest 'https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe' -OutFile $setup -UseBasicParsing
  if ((Get-AuthenticodeSignature $setup).Status -ne 'Valid') { Write-Host 'La descarga de Python no tiene una firma valida: no se instala.'; exit 1 }
  Start-Process $setup -ArgumentList '/quiet', 'InstallAllUsers=0', 'Include_launcher=0' -Wait
  $python = Join-Path $env:LOCALAPPDATA 'Programs\Python\Python312\python.exe'
  if (-not (Test-Path $python)) { Write-Host 'No se ha podido instalar Python: descargalo de https://www.python.org/downloads/ y vuelve a ejecutar esto.'; exit 1 }
}

& $python -m venv (Join-Path $dir 'venv')
$venv = Join-Path $dir 'venv\Scripts'
& "$venv\python.exe" -m pip install --quiet -r (Join-Path $dir 'requirements.txt')
if ($LASTEXITCODE) { Write-Host 'No se han podido instalar las dependencias.'; exit 1 }

& "$venv\python.exe" (Join-Path $dir 'sync.py') --configurar
if ($LASTEXITCODE) { Write-Host 'La primera sincronizacion ha fallado. Copia el error y vuelve a ejecutar esto.'; exit 1 }

# Al iniciar sesion, al desbloquear (tambien al volver de suspension) y, con el PC encendido, cada hora
$user = "$env:USERDOMAIN\$env:USERNAME"
$unlock = New-CimInstance -ClientOnly -CimClass (Get-CimClass -Namespace Root/Microsoft/Windows/TaskScheduler -ClassName MSFT_TaskSessionStateChangeTrigger) -Property @{ StateChange = 8; UserId = $user }
$action = New-ScheduledTaskAction -Execute "$venv\pythonw.exe" -Argument "`"$dir\sync.py`""
$triggers = @(
  (New-ScheduledTaskTrigger -AtLogOn -User $user),
  $unlock,
  (New-ScheduledTaskTrigger -Once -At (Get-Date).AddHours(1) -RepetitionInterval (New-TimeSpan -Hours 1))
)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName 'Life Planner - Garmin' -Action $action -Trigger $triggers -Settings $settings -Force | Out-Null
Write-Host 'Listo. El reloj se sincronizara solo.'
