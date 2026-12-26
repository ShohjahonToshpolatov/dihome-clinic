param([string]$HealthUrl='http://127.0.0.1:5081/api/health')
$ErrorActionPreference='Stop'
$identity=[Security.Principal.WindowsIdentity]::GetCurrent()
if(-not ([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)){throw 'Run PowerShell as Administrator.'}
$projectRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$node=(Get-Command node.exe -ErrorAction Stop).Source
$nodeVersion=& $node --version
if([int]($nodeVersion.TrimStart('v').Split('.')[0]) -lt 24){throw 'Node.js 24 or newer is required.'}
if(-not(Test-Path -LiteralPath (Join-Path $projectRoot '.env'))){throw 'Configure .env and verify the live clinic first.'}
if(-not(Test-Path -LiteralPath (Join-Path $projectRoot 'node_modules\exceljs\package.json'))){throw 'Run Start-Clinic.cmd first to install dependencies.'}
$health=Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 5
if($health.application -ne 'DiHome Medical Hospital' -or $health.demo){throw 'Start and verify the production clinic first. Autostart does not initialize or replace a database.'}
$runner=Join-Path $PSScriptRoot 'Run-Clinic-Task.ps1'
$powershell=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
$action=New-ScheduledTaskAction -Execute $powershell -Argument ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "'+$runner+'" -NodePath "'+$node+'"') -WorkingDirectory $projectRoot
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'DiHomeClinic' -Action $action -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $settings -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
Write-Host 'DiHomeClinic startup task installed. The running clinic has not been stopped.'
Write-Host 'Test on the next restart. Ensure .env uses absolute paths for any custom database path.'
