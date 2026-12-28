param([Parameter(Mandatory=$true)][string]$StateFile)
$ErrorActionPreference='Stop'
$state=Get-Content -LiteralPath $StateFile -Raw|ConvertFrom-Json
$healthy=$false
try{$health=Invoke-RestMethod 'http://127.0.0.1:5081/api/health' -TimeoutSec 2;$healthy=$health.ok -and $health.application -eq 'DiHome Medical Hospital'}catch{}
if(-not $healthy){Start-ScheduledTask -TaskName DiHomeClinic}
if($state.caddy){Start-ScheduledTask -TaskName DiHomeCaddy}
for($attempt=0;$attempt -lt 30;$attempt++){
 try{$health=Invoke-RestMethod -Uri ($state.url+'/api/health') -TimeoutSec 2;if($health.ok -and $health.application -eq 'DiHome Medical Hospital'){Start-Process $state.url;exit 0}}catch{}
 Start-Sleep -Seconds 1
}
throw 'DiHome HTTPS not ready. Check server Wi-Fi/IP, DHCP reservation, DiHomeClinic and DiHomeCaddy tasks. Certificates were not bypassed.'
