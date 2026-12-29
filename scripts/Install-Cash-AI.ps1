param([string]$InstallDirectory=(Join-Path $env:ProgramData 'DiHomeLocalAI'))
$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$ram=(Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory
if($ram -lt 14GB){throw 'Local 7B vision model needs at least 16 GB installed RAM. CRM is updated; configure a suitable local AI server in the CRM panel.'}
New-Item -ItemType Directory -Path $InstallDirectory -Force|Out-Null
& icacls.exe $InstallDirectory '/inheritance:r' '/grant:r' '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F'|Out-Null
if($LASTEXITCODE -ne 0){throw 'Local AI directory protection failed.'}
$ready=$false
try{$models=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 3;$ready=$true}catch{}
if(-not $ready){
 $exe=Join-Path $InstallDirectory 'ollama.exe'
 if(-not(Test-Path -LiteralPath $exe)){
  Write-Output 'Mahalliy AI dasturi rasmiy Ollama relizidan yuklanmoqda...'
  $release=Invoke-RestMethod -Uri 'https://api.github.com/repos/ollama/ollama/releases/latest' -Headers @{'User-Agent'='DiHome-Setup'} -TimeoutSec 30
  $asset=@($release.assets|Where-Object {$_.name -eq 'ollama-windows-amd64.zip'})
  if($asset.Count -ne 1 -or $asset[0].digest -notmatch '^sha256:[a-f0-9]{64}$' -or $asset[0].browser_download_url -notmatch '^https://github.com/ollama/ollama/releases/download/'){throw 'Official Ollama asset checksum unavailable; automatic installation stopped.'}
  $download=Join-Path $InstallDirectory 'ollama-download.zip'
  Invoke-WebRequest -UseBasicParsing -Uri $asset[0].browser_download_url -OutFile $download
  $actual=(Get-FileHash -LiteralPath $download -Algorithm SHA256).Hash.ToLowerInvariant()
  if(('sha256:'+$actual) -ne $asset[0].digest){throw 'Ollama download checksum mismatch.'}
  Expand-Archive -LiteralPath $download -DestinationPath $InstallDirectory -Force
  Remove-Item -LiteralPath $download
 }
 $run=Join-Path $PSScriptRoot 'Run-Local-AI.ps1'
 $ps=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
 $action=New-ScheduledTaskAction -Execute $ps -Argument ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "'+$run+'" -InstallDirectory "'+$InstallDirectory+'"') -WorkingDirectory $InstallDirectory
 $settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 20 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
 Register-ScheduledTask -TaskName DiHomeLocalAI -Action $action -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $settings -User SYSTEM -RunLevel Highest -Force|Out-Null
 Start-ScheduledTask -TaskName DiHomeLocalAI
 for($i=0;$i -lt 30;$i++){try{$models=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 2;$ready=$true;break}catch{Start-Sleep -Seconds 1}}
 if(-not $ready){throw 'Local AI did not start. Check the DiHomeLocalAI scheduled task.'}
}
if(-not @($models.models|Where-Object {$_.name -eq 'qwen2.5vl:7b'}).Count){
 Write-Output 'qwen2.5vl:7b modeli yuklanmoqda (taxminan 6 GB). Oynani yopmang. Internet tezligiga qarab vaqt talab qiladi.'
 # This downloads public model weights only; no clinic images are sent.
 $result=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/pull' -Method Post -ContentType 'application/json' -Body '{"model":"qwen2.5vl:7b","stream":false}' -TimeoutSec 14400
 if($result.status -ne 'success'){throw 'Local AI model download did not complete.'}
}
$verified=Invoke-RestMethod -Uri 'http://127.0.0.1:11434/api/tags' -TimeoutSec 10
if(-not @($verified.models|Where-Object {$_.name -eq 'qwen2.5vl:7b'}).Count){throw 'Model verification failed.'}
Write-Output 'Mahalliy model tekshirildi. CRMda har bir kamera hududini tanlang va nazoratli video sinovini bajaring.'
