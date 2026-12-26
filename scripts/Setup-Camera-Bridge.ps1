# Run in Windows PowerShell as Administrator, on the Agent DVR computer.
param([string]$ClinicUrl, [string]$CameraId, [string]$AgentCommands)
$ErrorActionPreference = 'Stop'
$identity = [Security.Principal.WindowsIdentity]::GetCurrent()
if (-not ([Security.Principal.WindowsPrincipal]::new($identity)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)) { throw 'Open Windows PowerShell as Administrator, then run this script again.' }
if (-not $ClinicUrl) { $ClinicUrl = Read-Host 'DiHome URL [http://127.0.0.1:5081]'; if (-not $ClinicUrl) {$ClinicUrl='http://127.0.0.1:5081'} }
$uri = [Uri]$ClinicUrl
if (-not $uri.IsAbsoluteUri -or $uri.Scheme -notin @('http','https') -or $uri.UserInfo -or $uri.Query -or $uri.Fragment -or $uri.AbsolutePath -ne '/') { throw 'Use the DiHome origin only, e.g. http://127.0.0.1:5081' }
$ClinicUrl = $uri.GetLeftPart([UriPartial]::Authority)
$health = Invoke-RestMethod -Uri ($ClinicUrl+'/api/health') -TimeoutSec 10
if ($health.application -ne 'DiHome Medical Hospital') { throw 'This is not a DiHome server.' }
if (-not $CameraId) { $CameraId=Read-Host 'Camera ID shown at the top of the Agent DVR camera editor [1]'; if(-not $CameraId){$CameraId='1'} }
if ($CameraId -notmatch '^\d{1,20}$') { throw 'Camera ID must contain digits only.' }
if (-not $AgentCommands) { $AgentCommands=Read-Host 'Full Agent DVR Commands folder [C:\Program Files\Agent\Commands]'; if(-not $AgentCommands){$AgentCommands='C:\Program Files\Agent\Commands'} }
if (-not (Test-Path -LiteralPath $AgentCommands -PathType Container)) { throw 'Commands folder not found. Find the real Agent DVR installation folder and run again.' }
$secure = Read-Host 'Paste the camera integration key from DiHome (input hidden)' -AsSecureString
$pointer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try { $token=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer) }
if ($token -notmatch '^[a-f0-9]{64}$') { throw 'Key must be 64 hexadecimal characters.' }
$bridgeRoot = Join-Path $env:ProgramData 'DiHomeCameraBridge'
New-Item -ItemType Directory -Path $bridgeRoot -Force | Out-Null
# Token and queue are readable only by local administrators, SYSTEM and service identity.
& icacls.exe $bridgeRoot '/inheritance:r' '/grant:r' '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F' ($identity.Name+':(OI)(CI)M') | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Could not protect bridge folder permissions.' }
$agentServices = Get-CimInstance Win32_Service | Where-Object { $_.PathName -match 'Agent(\.exe|DVR)' }
foreach ($service in $agentServices) {
    $account=$service.StartName
    if ($account -and $account -notin @('LocalSystem','NT AUTHORITY\LocalService','NT AUTHORITY\NetworkService')) {
        if ($account.StartsWith('.\')) {$account=$env:COMPUTERNAME+'\'+$account.Substring(2)}
        & icacls.exe $bridgeRoot '/grant' ($account+':(OI)(CI)M') | Out-Null
        if($LASTEXITCODE -ne 0){throw 'Could not grant Agent service access to bridge folder.'}
    } elseif ($account -eq 'NT AUTHORITY\LocalService') {
        & icacls.exe $bridgeRoot '/grant' '*S-1-5-19:(OI)(CI)M' | Out-Null
    } elseif ($account -eq 'NT AUTHORITY\NetworkService') {
        & icacls.exe $bridgeRoot '/grant' '*S-1-5-20:(OI)(CI)M' | Out-Null
    }
}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'Send-CameraEvent.ps1') -Destination (Join-Path $bridgeRoot 'Send-CameraEvent.ps1') -Force
[IO.File]::WriteAllText((Join-Path $bridgeRoot 'bridge.json'), (@{clinic_url=$ClinicUrl;token=$token}|ConvertTo-Json), [Text.UTF8Encoding]::new($false))
$token=$null
$powershell=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
foreach($kind in @('person','offline','online')) {
    $command="@echo off`r`n`"$powershell`" -NoProfile -NonInteractive -ExecutionPolicy Bypass -File `"$bridgeRoot\Send-CameraEvent.ps1`" -CameraId $CameraId -Type $kind`r`n"
    [IO.File]::WriteAllText((Join-Path $AgentCommands ('dihome-'+$kind+'.bat')), $command, [Text.Encoding]::ASCII)
}
$action=New-ScheduledTaskAction -Execute $powershell -Argument ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "'+$bridgeRoot+'\Send-CameraEvent.ps1" -Flush')
$triggers=@((New-ScheduledTaskTrigger -AtStartup),(New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 1)))
$settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Minutes 3) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName 'DiHomeCameraBridge' -Action $action -Trigger $triggers -Settings $settings -User 'SYSTEM' -RunLevel Highest -Force | Out-Null
Write-Host 'Bridge installed. Configure the three Agent DVR Actions as described in docs/AGENT-DVR-WINDOWS.md.'
Write-Host ('Queue status: '+$bridgeRoot+'\status.txt')
Write-Host 'Create a test reception event by running dihome-person.bat from the Commands folder.'
