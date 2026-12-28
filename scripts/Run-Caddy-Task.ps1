param([Parameter(Mandatory=$true)][string]$SettingsFile)
$ErrorActionPreference='Stop'
$cfg=Get-Content -LiteralPath $SettingsFile -Raw|ConvertFrom-Json
if(-not(Test-Path -LiteralPath $cfg.data_root)){throw 'Existing Caddy TLS storage is missing. Refusing to create a different CA.'}
if(-not(Test-Path -LiteralPath $cfg.config)){throw 'Original Caddyfile is missing.'}
$listener=Get-NetTCPConnection -LocalPort 443 -State Listen -ErrorAction SilentlyContinue|Select-Object -First 1
if($listener){
 $p=Get-CimInstance Win32_Process -Filter ('ProcessId='+$listener.OwningProcess)
 if($p.ExecutablePath -eq $cfg.exe){exit 0}
 throw 'Port 443 belongs to another program. No process was stopped.'
}
$env:XDG_DATA_HOME=Split-Path $cfg.data_root
$env:XDG_CONFIG_HOME=Split-Path $cfg.data_root
$log=Join-Path (Split-Path $SettingsFile) 'caddy-task.log'
& $cfg.exe run --config $cfg.config --adapter caddyfile >> $log 2>&1
exit $LASTEXITCODE
