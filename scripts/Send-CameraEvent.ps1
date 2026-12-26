param(
    [ValidatePattern('^\d{1,20}$')][string]$CameraId,
    [ValidateSet('person','offline','online')][string]$Type = 'person',
    [switch]$Flush
)
$ErrorActionPreference = 'Stop'
$bridgeRoot = $PSScriptRoot
$config = Get-Content -LiteralPath (Join-Path $bridgeRoot 'bridge.json') -Raw | ConvertFrom-Json
$queue = Join-Path $bridgeRoot 'queue'
New-Item -ItemType Directory -Path $queue -Force | Out-Null
if (-not $Flush) {
    if (-not $CameraId) { throw 'CameraId is required.' }
    $eventId = [guid]::NewGuid().ToString('N')
    $payload = @{ event_id=$eventId; camera_id=$CameraId; type=$Type; occurred_at=[DateTime]::UtcNow.ToString('o') }
    $temporary = Join-Path $queue ($eventId + '.tmp')
    [IO.File]::WriteAllText($temporary, ($payload | ConvertTo-Json -Compress), [Text.UTF8Encoding]::new($false))
    Move-Item -LiteralPath $temporary -Destination (Join-Path $queue ($eventId + '.json'))
}
# File lock shares the folder ACL across the Agent service and SYSTEM retry task.
$lock = $null
try {
    try { $lock = [IO.File]::Open((Join-Path $bridgeRoot 'flush.lock'), [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None) } catch [IO.IOException] { exit 0 }
    $uri = $config.clinic_url.TrimEnd('/') + '/api/camera/events'
    $processed = 0
    foreach ($item in (Get-ChildItem -LiteralPath $queue -Filter '*.json' | Sort-Object LastWriteTimeUtc)) {
        if ($processed -ge 100) { break }
        $processed++
        try {
            $json = [IO.File]::ReadAllText($item.FullName)
            $result = Invoke-RestMethod -Uri $uri -Method Post -Headers @{Authorization=('Bearer '+$config.token)} -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes($json)) -TimeoutSec 10
            Remove-Item -LiteralPath $item.FullName
            [IO.File]::WriteAllText((Join-Path $bridgeRoot 'status.txt'), ([DateTime]::UtcNow.ToString('o') + ' delivered'))
        } catch {
            $status = 0
            if ($_.Exception.Response) { $status = [int]$_.Exception.Response.StatusCode }
            [IO.File]::WriteAllText((Join-Path $bridgeRoot 'status.txt'), ([DateTime]::UtcNow.ToString('o') + ' pending; HTTP '+$status))
            if ($status -in @(400,413,415)) {
                $rejected = Join-Path $bridgeRoot 'rejected'
                New-Item -ItemType Directory -Path $rejected -Force | Out-Null
                Move-Item -LiteralPath $item.FullName -Destination (Join-Path $rejected $item.Name) -Force
                continue
            }
            break
        }
    }
} finally {
    if ($lock) { $lock.Dispose() }
}
