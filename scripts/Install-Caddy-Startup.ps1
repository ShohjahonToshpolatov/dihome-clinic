param([Parameter(Mandatory=$true)][string]$ClinicPath,[string]$CaddyConfig='C:\Caddy\Caddyfile',[string]$CaddyDataPath,[switch]$PlanOnly)
$ErrorActionPreference='Stop'
if(-not(Test-Path -LiteralPath (Join-Path $ClinicPath 'package.json'))){throw 'DiHome clinic path is missing.'}
if(-not(Test-Path -LiteralPath $CaddyConfig)){throw 'Original Caddyfile not found. Select the existing Caddyfile, not a new configuration.'}
$config=(Resolve-Path -LiteralPath $CaddyConfig).Path
$exe=Join-Path (Split-Path $config) 'caddy.exe'
if(-not(Test-Path -LiteralPath $exe)){throw 'caddy.exe must be beside the selected original Caddyfile.'}
$dataRoot=if($CaddyDataPath){[IO.Path]::GetFullPath($CaddyDataPath)}else{Join-Path $env:APPDATA 'Caddy'}
$running=@(Get-CimInstance Win32_Process -Filter "Name='caddy.exe'"|Where-Object {$_.ExecutablePath -eq $exe})
if($running.Count -gt 1){throw 'Multiple Caddy processes found. Resolve existing startup configuration first.'}
if($running.Count -eq 1 -and -not $CaddyDataPath){
 $owner=Invoke-CimMethod -InputObject $running[0] -MethodName GetOwnerSid
 $profile=(Get-ItemProperty -LiteralPath ('HKLM:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\ProfileList\'+$owner.Sid) -ErrorAction Stop).ProfileImagePath
 $dataRoot=Join-Path ([Environment]::ExpandEnvironmentVariables($profile)) 'AppData\Roaming\Caddy'
}
if(-not(Test-Path -LiteralPath (Join-Path $dataRoot 'pki\authorities\local\root.crt'))){throw 'Existing local CA not found in original user profile. Custom storage requires IT setup; no new certificate authority was created.'}
if($PlanOnly){@{exe=$exe;config=$config;data_root=$dataRoot}|ConvertTo-Json;return}
# Do not change the Caddyfile or copy/distribute private keys. Keep the existing CA path.
$env:XDG_DATA_HOME=Split-Path $dataRoot
$env:XDG_CONFIG_HOME=Split-Path $dataRoot
& $exe validate --config $config --adapter caddyfile
if($LASTEXITCODE -ne 0){throw 'Existing Caddy configuration did not validate.'}
$private=Join-Path $ClinicPath 'private\launcher';New-Item -ItemType Directory -Path $private -Force|Out-Null
& icacls.exe $private '/inheritance:r' '/grant:r' '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' |Out-Null
if($LASTEXITCODE -ne 0){throw 'Could not protect launcher settings.'}
$settingsFile=Join-Path $private 'caddy.json'
[IO.File]::WriteAllText($settingsFile,(@{exe=$exe;config=$config;data_root=$dataRoot}|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
$ps=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$action=New-ScheduledTaskAction -Execute $ps -Argument ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "'+(Join-Path $ClinicPath 'scripts\Run-Caddy-Task.ps1')+'" -SettingsFile "'+$settingsFile+'"') -WorkingDirectory (Split-Path $config)
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask -TaskName DiHomeCaddy -Action $action -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $settings -User SYSTEM -RunLevel Highest -Force|Out-Null
Write-Output 'Existing Caddyfile and certificate storage preserved. DiHomeCaddy startup registered.'
