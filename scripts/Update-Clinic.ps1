param([Parameter(Mandatory=$true)][string]$ClinicPath, [string]$HealthUrl='http://127.0.0.1:5081/api/health')
$ErrorActionPreference='Stop'
$sourceRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$targetRoot=(Resolve-Path -LiteralPath $ClinicPath).Path
if ($sourceRoot.TrimEnd('\') -eq $targetRoot.TrimEnd('\')) { throw 'Run this script from the NEW downloaded folder; ClinicPath must point to the OLD installation.' }
$manifest=Get-Content -LiteralPath (Join-Path $targetRoot 'package.json') -Raw | ConvertFrom-Json
if ($manifest.name -ne 'dihome-clinic') { throw 'Target folder is not dihome-clinic. Nothing copied.' }
$envPath=Join-Path $targetRoot '.env'
$legacyDatabase=Join-Path $targetRoot 'data\clinic-counter-live.sqlite'
if((Test-Path -LiteralPath $legacyDatabase) -and (-not(Test-Path -LiteralPath $envPath) -or -not(Select-String -LiteralPath $envPath -Pattern '^CLINIC_DB_FILE=.+'))){
    throw 'Legacy clinic-counter-live.sqlite found. First set CLINIC_DB_FILE in your existing .env to the original live database absolute path. See docs/AGENT-DVR-WINDOWS.md. Nothing copied.'
}
$running=$false
try { $health=Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 2; $running=$health.application -in @('DiHome Medical Hospital','Shifo Clinic') } catch { }
if($running){throw 'Stop DiHome first (console Ctrl+C or DiHomeClinic task). Then run the updater again. Do not stop Agent DVR.'}
$backup=Join-Path $targetRoot ('backups\camera-update-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff'))
New-Item -ItemType Directory -Path $backup -Force | Out-Null
foreach($name in @('src','public','scripts','docs','data','.env','package.json','package-lock.json','README.md')) {
    $old=Join-Path $targetRoot $name
    if(Test-Path -LiteralPath $old){Copy-Item -LiteralPath $old -Destination $backup -Recurse -Force}
}
foreach($name in @('src','public','scripts','docs')) {
    $source=Join-Path $sourceRoot $name
    $destination=Join-Path $targetRoot $name
    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    Get-ChildItem -LiteralPath $source -Force | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination $destination -Recurse -Force}
}
foreach($name in @('package.json','package-lock.json','README.md','Start-Clinic.cmd','Start-Clinic.ps1','.env.example')) {
    Copy-Item -LiteralPath (Join-Path $sourceRoot $name) -Destination (Join-Path $targetRoot $name) -Force
}
Write-Host ('Updated code. Existing .env and data remain in: '+$targetRoot)
Write-Host ('Backup: '+$backup)
Write-Host 'Verify your existing database path before starting. See docs/AGENT-DVR-WINDOWS.md.'
Write-Host 'Run Start-Clinic.cmd from the OLD installation folder, then sign in as owner.'
