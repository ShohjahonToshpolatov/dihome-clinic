param([Parameter(Mandatory=$true)][string]$NodePath)
$ErrorActionPreference='Stop'
$projectRoot=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
Set-Location -LiteralPath $projectRoot
$logs=Join-Path $projectRoot 'private\logs'
New-Item -ItemType Directory -Path $logs -Force | Out-Null
$log=Join-Path $logs ('clinic-'+(Get-Date -Format 'yyyy-MM-dd')+'.log')
& $NodePath (Join-Path $projectRoot 'src\server.mjs') >> $log 2>&1
exit $LASTEXITCODE
