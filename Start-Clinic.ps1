$ErrorActionPreference = 'Stop'
$projectRoot = $PSScriptRoot
Set-Location -LiteralPath $projectRoot
try {
    $health = Invoke-RestMethod -Uri 'http://127.0.0.1:5081/api/health' -TimeoutSec 2
    if ($health.application -in @('Shifo Clinic','DiHome Medical Hospital')) {
        Write-Host 'DiHome Medical Hospital is already running: http://localhost:5081'
        exit 0
    }
} catch { }
if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    throw 'Node.js 24 or newer is required.'
}
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'node_modules\exceljs\package.json'))) {
    Write-Host 'Installing locked application dependencies...'
    & npm.cmd ci --omit=dev --cache (Join-Path $projectRoot '.npm-cache')
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
}
Write-Host 'DiHome Medical Hospital: http://localhost:5081'
Write-Host 'Sign in with your individual clinic account.'
& node.exe (Join-Path $projectRoot 'src\server.mjs')
exit $LASTEXITCODE
