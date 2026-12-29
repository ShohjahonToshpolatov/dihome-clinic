param([Parameter(Mandatory=$true)][string]$JobFile)
$ErrorActionPreference='Stop'
[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12
$job=Get-Content -LiteralPath $JobFile -Raw | ConvertFrom-Json
$root=[IO.Path]::GetFullPath($job.clinic_path)
$fresh=$job.new_install -eq '1'
$cameraEnabled=$job.enable_camera -eq '1'
$useExistingCamera=$cameraEnabled -and $job.use_existing_camera -eq '1'
$source=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$clinicUrl=if($job.clinic_url){$job.clinic_url.TrimEnd('/')}else{'http://127.0.0.1:5081'}
$clinicUri=[Uri]$clinicUrl
$localNames=@('127.0.0.1','localhost',$env:COMPUTERNAME)+@(Get-NetIPAddress -AddressFamily IPv4 | Select-Object -ExpandProperty IPAddress)
function Step($message){Write-Output $message}
function SignedDownload($url,$path,$publisher){
 Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $path
 $signature=Get-AuthenticodeSignature -LiteralPath $path
 if($signature.Status -ne 'Valid' -or $signature.SignerCertificate.Subject -notmatch $publisher){throw 'Downloaded installer signature was not accepted.'}
}
function SetEnv($name,$value){
 if($value -match '[\r\n]'){throw 'Invalid setting value'}
 $path=Join-Path $root '.env';$lines=@(Get-Content -LiteralPath $path | Where-Object {$_ -notmatch ('^'+[regex]::Escape($name)+'=')})
 $lines+=($name+'='+$value);[IO.File]::WriteAllLines($path,$lines,[Text.UTF8Encoding]::new($false))
}
function Agent($command,$parameters=@{}){
 $query=($parameters.GetEnumerator()|ForEach-Object {[Uri]::EscapeDataString($_.Key)+'='+[Uri]::EscapeDataString([string]$_.Value)}) -join '&'
 $reply=Invoke-RestMethod -Uri ('http://127.0.0.1:8090/command/'+$command+'?'+$query) -TimeoutSec 20
 if($reply.error -or $reply.status -eq 'Command not found' -or $reply.status -eq 'error'){throw ('Agent step needs attention: '+$command)}
 return $reply
}
try{
 if($clinicUri.Scheme -notin @('http','https') -or $clinicUri.Host -notin $localNames -or $clinicUri.UserInfo -or $clinicUri.Query -or $clinicUri.Fragment -or $clinicUri.AbsolutePath -ne '/'){throw 'DiHome URL must use this server current local IP, for example 192.168.1.69.'}
 if($clinicUri.Scheme -eq 'https' -and -not(Test-Path -LiteralPath $job.caddy_config)){throw 'Select the original Caddyfile before updating.'}
 if($clinicUri.Scheme -eq 'https'){
  . (Join-Path $source 'scripts\Clinic-Caddy-Endpoint.ps1')
  Get-ClinicCaddyPlan -Content ([IO.File]::ReadAllText($job.caddy_config)) -ClinicUrl $clinicUrl|Out-Null
 }
 if($fresh){
  if(Get-NetTCPConnection -LocalPort 5081 -State Listen -ErrorAction SilentlyContinue){throw 'Port 5081 is in use. Stop the previous clinic before a fresh installation; its files are not deleted.'}
  & (Join-Path $PSScriptRoot 'New-Clinic.ps1') -ClinicPath $root -OwnerPassword $job.owner_password
  $job.owner='admin';$job.database_path=Join-Path $root 'data\clinic-live.sqlite'
 }
 if((Get-Content (Join-Path $root 'package.json') -Raw|ConvertFrom-Json).name -ne 'dihome-clinic'){throw 'Choose the original DiHome folder.'}
 $database=[IO.Path]::GetFullPath($job.database_path)
 if(-not $fresh -and -not(Test-Path -LiteralPath $database -PathType Leaf)){throw 'Original live database file not found.'}
 if(-not(Test-Path -LiteralPath (Join-Path $root '.env'))){throw 'Original .env file not found.'}
 if($job.clear_patients -eq '1' -and (Select-String -LiteralPath (Join-Path $root '.env') -Pattern '^CLINIC_PATIENT_CLEANUP_DONE=1$' -Quiet)){throw 'Patient cleanup was already applied. Disable the cleanup checkbox to update or configure cameras.'}
 if($useExistingCamera){. (Join-Path $source 'scripts\Existing-Agent-Camera.ps1');$existingAgentCamera=Get-ExistingAgentCamera -CameraId $job.existing_camera_id}
 if($cameraEnabled -and -not $useExistingCamera -and $job.rtsp -notmatch '^rtsps?://[^/\s]+'){throw 'Camera enabled: a valid RTSP address is required.'}
 Step '1/8: DiHome owner hisobi va zaxira tekshirilmoqda...'
 $session=New-Object Microsoft.PowerShell.Commands.WebRequestSession
 if(-not $fresh){
 if(-not(Get-NetTCPConnection -LocalPort 5081 -State Listen -ErrorAction SilentlyContinue)){
  $existingNode=(Get-Command node.exe -ErrorAction Stop).Source
  Start-Process -FilePath $existingNode -ArgumentList ('"'+(Join-Path $root 'src\server.mjs')+'"') -WorkingDirectory $root -WindowStyle Hidden|Out-Null
  $oldReady=$false
  for($i=0;$i -lt 20;$i++){try{$probe=Invoke-RestMethod 'http://127.0.0.1:5081/api/health' -TimeoutSec 2;if($probe.ok){$oldReady=$true;break}}catch{};Start-Sleep -Seconds 1}
  if(-not $oldReady){throw 'Existing DiHome did not start from the selected folder.'}
 }
 . (Join-Path $source 'scripts\Clinic-Local-Backup.ps1')
 $backupName=Invoke-ClinicLocalBackup -Owner $job.owner -Password $job.owner_password
 Step ('Yaxlit baza zaxirasi: '+$backupName)
 }
 Step '2/8: Windows dasturlari tekshirilmoqda...'
 $nodeCommand=Get-Command node.exe -ErrorAction SilentlyContinue
 if(-not $nodeCommand -or [int]((& $nodeCommand.Source --version).TrimStart('v').Split('.')[0]) -lt 24){
  $index=Invoke-RestMethod 'https://nodejs.org/dist/index.json'
  $version=($index|Where-Object {$_.version -match '^v24\.'}|Select-Object -First 1).version
  $msi=Join-Path $PSScriptRoot 'node-install.msi'
  SignedDownload ('https://nodejs.org/dist/'+$version+'/node-'+$version+'-x64.msi') $msi 'OpenJS|Node.js'
  $install=Start-Process msiexec.exe -ArgumentList @('/i',('"'+$msi+'"'),'/qn','/norestart') -Wait -PassThru -WindowStyle Hidden
  if($install.ExitCode -notin @(0,3010)){throw 'Node.js installation failed.'}
  $env:Path=[Environment]::GetEnvironmentVariable('Path','Machine')+';'+[Environment]::GetEnvironmentVariable('Path','User')
 }
 Step '3/8: Eski DiHome xavfsiz toxtatilmoqda...'
 $listener=Get-NetTCPConnection -LocalPort 5081 -State Listen -ErrorAction SilentlyContinue|Select-Object -First 1
 if($listener){
  $process=Get-CimInstance Win32_Process -Filter ('ProcessId='+$listener.OwningProcess)
  if($process.Name -ne 'node.exe' -or $process.CommandLine -notmatch [regex]::Escape((Join-Path $root 'src\server.mjs'))){throw 'Close the existing DiHome console with Ctrl+C, then press Install again. Other processes were not stopped.'}
  $task=Get-ScheduledTask -TaskName 'DiHomeClinic' -ErrorAction SilentlyContinue
  if($task){Stop-ScheduledTask -TaskName 'DiHomeClinic'}
  Stop-Process -Id $listener.OwningProcess -Force
 }
 $originalEnv=Join-Path $root 'private\installer-env-before.txt';New-Item -ItemType Directory -Path (Split-Path $originalEnv) -Force|Out-Null
 if(-not(Test-Path $originalEnv)){Copy-Item -LiteralPath (Join-Path $root '.env') -Destination $originalEnv}
 if($job.clear_patients -eq '1'){
  if($fresh){throw 'Patient cleanup requires the EXISTING clinic database.'}
  $reportFile=Join-Path $root 'private\patient-cleanup-report.json'
  & node.exe (Join-Path $source 'src\patient-cleanup.mjs') --source $database --backup-root (Join-Path $root 'backups\patient-cleanup') --report $reportFile
  if($LASTEXITCODE -ne 0){throw 'Cleanup verification failed. Original database was not changed.'}
  $cleanup=Get-Content -LiteralPath $reportFile -Raw|ConvertFrom-Json
  $retained=($cleanup.retained|ForEach-Object {$_.table+': '+$_.count}) -join [Environment]::NewLine
  $removed=($cleanup.deleted|ForEach-Object {$_.table_name+': '+$_.n}) -join [Environment]::NewLine
  Add-Type -AssemblyName System.Windows.Forms
  $choice=[Windows.Forms.MessageBox]::Show(('SAQLANADI / PRESERVED:'+[Environment]::NewLine+$retained+[Environment]::NewLine+[Environment]::NewLine+'TEST BEMOR VA BOG''LIQ YOZUVLAR TOZALANADI:'+[Environment]::NewLine+$removed+[Environment]::NewLine+[Environment]::NewLine+'Original baza va backup saqlangan. Shu tozalangan nusxaga otilsinmi?'),'DiHome - patient cleanup',[Windows.Forms.MessageBoxButtons]::YesNo,[Windows.Forms.MessageBoxIcon]::Warning)
  if($choice -ne [Windows.Forms.DialogResult]::Yes){
   Start-Process -FilePath (Get-Command node.exe).Source -ArgumentList ('"'+(Join-Path $root 'src\server.mjs')+'"') -WorkingDirectory $root -WindowStyle Hidden|Out-Null
   throw 'Cleanup cancelled. Original database remains selected.'
  }
  $database=$cleanup.file
  SetEnv 'CLINIC_PATIENT_CLEANUP_DONE' '1'
 }
 SetEnv 'CLINIC_DB_FILE' ($database.Replace('\','/'));SetEnv 'CLINIC_MODE' 'production';SetEnv 'CLINIC_AGENT_POLL' $(if($cameraEnabled){'1'}else{'0'})
 if(-not $fresh){& (Join-Path $source 'scripts\Update-Clinic.ps1') -ClinicPath $root}
 Step '4/8: Paketlar va avtomatik ishga tushish...'
 Push-Location $root
 try{& npm.cmd ci --omit=dev --no-audit --no-fund;if($LASTEXITCODE -ne 0){throw 'Dependency installation failed.'}}finally{Pop-Location}
 $node=(Get-Command node.exe).Source;$ps=Join-Path $env:SystemRoot 'System32\WindowsPowerShell\v1.0\powershell.exe'
 $runner=Join-Path $root 'scripts\Run-Clinic-Task.ps1'
 $action=New-ScheduledTaskAction -Execute $ps -Argument ('-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "'+$runner+'" -NodePath "'+$node+'"') -WorkingDirectory $root
 $settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 999 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
 Register-ScheduledTask -TaskName DiHomeClinic -Action $action -Trigger (New-ScheduledTaskTrigger -AtStartup) -Settings $settings -User SYSTEM -RunLevel Highest -Force|Out-Null
 Start-ScheduledTask -TaskName DiHomeClinic
 for($i=0;$i -lt 30;$i++){try{$ready=Invoke-RestMethod 'http://127.0.0.1:5081/api/health' -TimeoutSec 2;if($ready.ok){break}}catch{};Start-Sleep -Seconds 1}
 if(-not $ready.ok){throw 'DiHome startup failed. See private/logs.'}
 if($fresh){SetEnv 'CLINIC_OWNER_PASSWORD' ''}
 $caddyEnabled=$clinicUri.Scheme -eq 'https'
 if($caddyEnabled){
  & (Join-Path $root 'scripts\Install-Caddy-Startup.ps1') -ClinicPath $root -CaddyConfig $job.caddy_config
  Start-ScheduledTask -TaskName DiHomeCaddy
  $caddyReady=$false
  for($i=0;$i -lt 20;$i++){if(Get-NetTCPConnection -LocalPort 443 -State Listen -ErrorAction SilentlyContinue){$caddyReady=$true;break};Start-Sleep -Seconds 1}
  if(-not $caddyReady){throw 'Caddy did not start. See private/launcher/caddy-task.log.'}
  Set-ClinicCaddyEndpoint -SettingsFile (Join-Path $root 'private\launcher\caddy.json') -ClinicUrl $clinicUrl
 }
 # Save only after the original HTTPS endpoint is healthy; no certificate bypass.
 $finalHealth=$null
 for($i=0;$i -lt 15;$i++){try{$finalHealth=Invoke-RestMethod -Uri ($clinicUrl+'/api/health') -TimeoutSec 3;if($finalHealth.ok -and $finalHealth.application -eq 'DiHome Medical Hospital'){break}}catch{};Start-Sleep -Seconds 1}
 if(-not $finalHealth.ok -or $finalHealth.application -ne 'DiHome Medical Hospital'){throw 'Clinic HTTPS health failed. Check the current IP, original Caddy CA trust and Caddy task log.'}
 if($cameraEnabled){
 if($useExistingCamera){
  $cashId=''
  if($job.add_cash_camera -eq '1'){
   . (Join-Path $root 'scripts\Add-Cash-Camera.ps1')
   $cashId=Add-ClinicCashCamera -Username $job.camera_user -Password $job.camera_password
   try{
    Agent 'setAIFind' @{ot=2;oid=$cashId;objects='person'}|Out-Null
    Agent 'setaimode' @{ot=2;oid=$cashId;ai='object';mode='interval'}|Out-Null
    Agent 'objectdetecton' @{ot=2;oid=$cashId}|Out-Null
   }catch{Step 'D24 video qurilmasi qoshildi. Internal AI/model/litsenziyani Agent oynasida yakunlash kerak.'}
   Step ('Kassa D24 Agent ID: '+$cashId+'. Jonli video va AI person alertini joyida tekshiring.')
  }
  $login=Invoke-RestMethod -Uri ($clinicUrl+'/api/login') -Method Post -ContentType 'application/json' -Body (@{username=$job.owner;password=$job.owner_password}|ConvertTo-Json) -WebSession $session
  $configuration=@{agent_url='http://127.0.0.1:8090';camera_id=[string]$existingAgentCamera.oid;name=$existingAgentCamera.name;wait_minutes=5;min_presence_seconds=60}
  $previousCamera=Invoke-RestMethod -Uri ($clinicUrl+'/api/camera') -WebSession $session
  if(-not $cashId){$cashId=[string]$previousCamera.camera.cash_camera_id}
  if(-not $cashId){$allCameras=Agent 'getObjects';$knownCash=@($allCameras.objectList|Where-Object {$_.notes -eq 'DiHome managed cash D24' -or $_.name -eq 'DiHome Kassa D24'});if($knownCash.Count -eq 1){$cashId=[string]$knownCash[0].id}}
  if($cashId){$configuration.cash_camera_id=$cashId}
  Invoke-RestMethod -Uri ($clinicUrl+'/api/camera/config') -Method Post -ContentType 'application/json' -Body ($configuration|ConvertTo-Json) -WebSession $session -Headers @{'x-csrf-token'=$login.csrf}|Out-Null
  $key=Invoke-RestMethod -Uri ($clinicUrl+'/api/camera/token') -Method Post -ContentType 'application/json' -Body '{}' -WebSession $session -Headers @{'x-csrf-token'=$login.csrf}
  . (Join-Path $root 'scripts\Install-Local-Camera-Rules.ps1')
  $ids=@([string]$existingAgentCamera.oid);if($cashId){$ids+=[string]$cashId}
  Install-LocalCameraRules -CameraIds $ids -Token $key.token
  $key=$null
  Step 'Mavjud reception kamera DiHome ga ulandi. Agent kamera/RTSP/AI/yozuv/litsenziya sozlamalari ozgarmadi.'
  Step 'Odam hodisalari lokal CRM ga yuboriladi. Pul/karta AI uchun CRMda hudud va modelni sozlang.'
  Start-Process ($clinicUrl+'/#camera')
 }else{
 Step '5/8: Agent DVR ornatilmoqda...'
 try{$agentStatus=Agent 'getStatus'}catch{$agentStatus=$null}
 if(-not $agentStatus){
  $setup=Join-Path $PSScriptRoot 'AgentDVRSetup.exe'
  SignedDownload 'https://github.com/ispysoftware/agent-install-scripts/releases/download/v8.4.4.0/AgentDVRSetup_8_4_4_0.exe' $setup 'iSpy|Developer.?In.?A.?Box'
  $installed=Start-Process -FilePath $setup -ArgumentList '/S /NOFIREWALL /PORT=8090' -Wait -PassThru -WindowStyle Hidden
  if($installed.ExitCode -ne 0){throw 'Agent DVR installer failed.'}
 }
 $agentStatus=$null
 for($i=0;$i -lt 45;$i++){try{$agentStatus=Agent 'getStatus';break}catch{};Start-Sleep -Seconds 1}
 if(-not $agentStatus){throw 'Agent API unavailable on port 8090. Check Agent service or API authentication.'}
 Step '6/8: Reception kamerasi qoshilmoqda...'
 $objects=Agent 'getObjects';$managed=@($objects.objectList|Where-Object {$_.notes -eq 'DiHome managed reception'})
 if($managed.Count -gt 1){throw 'More than one managed reception camera found.'}
 $parameters=@{name='DiHome Reception';substream=$job.rtsp;mainstream=$job.rtsp;username=$job.camera_user;password=$job.camera_password;alerts=1;record=1;raw=1;fps=5;notes='DiHome managed reception'}
 if($managed.Count -eq 1){$parameters.ot=2;$parameters.oid=$managed[0].id}
 $camera=Agent 'addCamera' $parameters
 Step '7/8: DiHome kamera ulanishi sozlanmoqda...'
 $login=Invoke-RestMethod -Uri ($clinicUrl+'/api/login') -Method Post -ContentType 'application/json' -Body (@{username=$job.owner;password=$job.owner_password}|ConvertTo-Json) -WebSession $session
 Invoke-RestMethod -Uri ($clinicUrl+'/api/camera/config') -Method Post -ContentType 'application/json' -Body (@{agent_url='http://127.0.0.1:8090';camera_id=[string]$camera.oid;name='Reception';wait_minutes=10}|ConvertTo-Json) -WebSession $session -Headers @{'x-csrf-token'=$login.csrf}|Out-Null
 $pending=$false
 try{Agent 'setAIFind' @{ot=2;oid=$camera.oid;objects='person'}|Out-Null;Agent 'setaimode' @{ot=2;oid=$camera.oid;ai='object';mode='detected'}|Out-Null;Agent 'objectdetecton' @{ot=2;oid=$camera.oid}|Out-Null}catch{$pending=$true}
 Step '8/8: Yakuniy tekshiruv...'
 $state=Agent 'getObject' @{ot=2;oid=$camera.oid}
 if(-not $state.data.connected){$pending=$true}
 Step 'DiHome yangilandi, startup va kamera API polling ulandi. Actions / bridge kaliti talab qilinmaydi.'
 Step 'Agent DVR oynasida biznes litsenziya, Internal AI modeli, reception hududi va disk saqlash limitini tekshiring. Haqiqiy person hodisasi bilan sinang.'
 if($pending){Step 'HOLAT: KAMERA / AI SOZLASHNI YAKUNLASH KERAK.'}else{Step 'HOLAT: ULANDI. AI ANIQLIGI VA VIDEO SAQLASHNI JOYIDA SINANG.'}
 Start-Process ($clinicUrl+'/#camera')
 Start-Process 'http://127.0.0.1:8090'
 }
 }else{
  Step 'CRM VA 80 MM CHEK YANGILANDI. Kamera/Agent DVR ornatilmadi; keyingi ochish faqat DiHome ni ishga tushiradi.'
  Start-Process $clinicUrl
 }
 $privateAI=Join-Path ([IO.Path]::GetDirectoryName($database)) 'private'
 New-Item -ItemType Directory -Path $privateAI -Force|Out-Null
 & icacls.exe $privateAI '/inheritance:r' '/grant:r' '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F'|Out-Null
 if($LASTEXITCODE -ne 0){throw 'AI credentials directory protection failed.'}
 if($job.install_local_ai -eq '1'){
  try{& (Join-Path $root 'scripts\Install-Cash-AI.ps1')}catch{Step ('AI MODEL SOZLASH TUGAMADI: '+$_.Exception.Message);Step 'CRM yangilandi. AI ishga tushgan deb hisoblamang. CRMdagi AI panelida sozlashni yakunlang.'}
 }
 $verifySession=New-Object Microsoft.PowerShell.Commands.WebRequestSession
 $verifyLogin=Invoke-RestMethod -Uri ($clinicUrl+'/api/login') -Method Post -ContentType 'application/json' -Body (@{username=$job.owner;password=$job.owner_password}|ConvertTo-Json) -WebSession $verifySession
 $aiState=Invoke-RestMethod -Uri ($clinicUrl+'/api/cash-ai') -WebSession $verifySession
 if(-not $aiState.config){throw 'AI Kassa panel verification failed.'}
 & (Join-Path $root 'scripts\Save-Launcher.ps1') -ClinicPath $root -ClinicUrl $clinicUrl -Caddy:$caddyEnabled -LauncherExe $job.launcher_exe
 Step 'CRM 0.13.0 paneli tekshirildi. AI Kassa nazorati > har bir kamera hududini saqlang > tahlilni yoqing > nazoratli video sinovini bajaring.'
 Start-Process ($clinicUrl+'/#camera')
}catch{
 Step 'ORNATISH TOXTADI. Avval bajarilgan amallar saqlangan. Zaxiralar klinika backups papkasida.'
 $safeMessage=$_.Exception.Message.Split([Environment]::NewLine)[0]
 if($safeMessage -match 'rtsp|https?://|password='){Step 'Kamera yoki server ulanishini tekshiring.'}else{Step ('Sabab: '+$safeMessage)}
 exit 1
}finally{Remove-Item -LiteralPath $JobFile -Force -ErrorAction SilentlyContinue}
