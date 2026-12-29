param([string]$Scenario)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
function Assert($ok,$message){if(-not $ok){throw $message}}
if($Scenario -eq 'form'){
 Add-Type -Path (Join-Path $root 'installer\Setup.cs') -ReferencedAssemblies System.Windows.Forms,System.Drawing,System.Web.Extensions,System.IO.Compression,System.IO.Compression.FileSystem -WarningAction SilentlyContinue
 $type=[AppDomain]::CurrentDomain.GetAssemblies()|ForEach-Object {$_.GetType('Setup')}|Where-Object {$_}|Select-Object -First 1
 $form=[Activator]::CreateInstance($type,$true)
 $flags=[Reflection.BindingFlags]'Instance,NonPublic,Public'
 function Field($name){$type.GetField($name,$flags).GetValue($form)}
 function Validate { $type.GetMethod('ValidateInputs',$flags).Invoke($form,@()) }
 $tmp=Join-Path ([IO.Path]::GetTempPath()) ('dihome-form-'+[Guid]::NewGuid())
 New-Item -ItemType Directory -Path $tmp|Out-Null
 try{
  Assert ($null -ne $type.GetMethod('ValidateInputs',$flags)) 'Missing field-specific installer validation'
  Assert ((Field 'camera').Checked -and (Field 'existingCamera').Checked) 'AI upgrade must default to the existing cameras'
  Assert ((Field 'localAI').Checked) 'AI upgrade must offer local model installation by default'
  (Field 'folder').Text=$tmp;(Field 'database').Text=Join-Path $tmp 'live.sqlite';[IO.File]::WriteAllText((Field 'database').Text,'test fixture')
  (Field 'owner').Text='owner';(Field 'password').Text='TestOnly1234!';(Field 'consent').Checked=$true
  (Field 'clinicUrl').Text='http://127.0.0.1:5081';(Field 'camera').Checked=$false
  Assert (-not (Field 'rtsp').Enabled) 'RTSP must be disabled when camera is off'
  Assert (-not (Field 'cameraUser').Enabled) 'Camera username must be disabled'
  Assert (-not (Field 'cameraPassword').Enabled) 'Camera password must be disabled'
  Assert ([string]::IsNullOrEmpty((Validate))) 'CRM/printer must accept empty camera fields'
  (Field 'rtsp').Text='invalid stale value';(Field 'cameraUser').Text='stale user';(Field 'cameraPassword').Text='stale secret'
  Assert ([string]::IsNullOrEmpty((Validate))) 'Disabled camera must ignore stale invalid RTSP'
  $job=$type.GetMethod('CreateJob',$flags).Invoke($form,@())
  Assert ($job['enable_camera'] -eq '0' -and $job['rtsp'] -eq '' -and $job['camera_user'] -eq '' -and $job['camera_password'] -eq '') 'Disabled camera must not serialize credentials'
  Assert ($job['clear_patients'] -eq '0') 'Patient cleanup must default to off'
  (Field 'password').Text='';$message=Validate
  Assert ($message -match 'Owner' -and $message -notmatch 'RTSP') 'Missing owner password must not produce camera error'
  (Field 'password').Text='TestOnly1234!';(Field 'existingCamera').Checked=$false;(Field 'camera').Checked=$true;(Field 'rtsp').Text=''
  Assert ((Field 'rtsp').Enabled) 'Camera checkbox must enable RTSP'
  Assert ((Validate) -match 'RTSP') 'Enabled camera requires valid RTSP'
  (Field 'rtsp').Text='rtspgarbage';Assert ((Validate) -match 'RTSP') 'RTSP prefix alone is not valid'
  (Field 'rtsp').Text='rtsps://192.168.1.20:554/channel/1';(Field 'cameraUser').Text='';(Field 'cameraPassword').Text=''
  Assert ([string]::IsNullOrEmpty((Validate))) 'Camera credentials are optional for streams without authentication'
  (Field 'clearPatients').Checked=$true;$job=$type.GetMethod('CreateJob',$flags).Invoke($form,@());Assert ($job['clear_patients'] -eq '1') 'Cleanup opt-in must reach backend'
  Assert ($null -ne $type.GetField('existingCamera',$flags)) 'Installer must support attaching the already configured reception camera'
  (Field 'existingCamera').Checked=$true;(Field 'rtsp').Text='';(Field 'cameraId').Text='1'
  Assert ([string]::IsNullOrEmpty((Validate))) 'Existing Agent camera must not require a second RTSP or recorder password'
  Assert (-not (Field 'rtsp').Enabled) 'Existing camera mode must disable recorder settings'
  $job=$type.GetMethod('CreateJob',$flags).Invoke($form,@());Assert ($job['use_existing_camera'] -eq '1' -and $job['existing_camera_id'] -eq '1' -and $job['rtsp'] -eq '') 'Existing camera ID must reach the installer without recorder credentials'
 }finally{$form.Dispose();Remove-Item -LiteralPath $tmp -Recurse -Force}
}
if($Scenario -in @('camera-off','cleanup-off')){
 $tokens=$null;$errors=$null;$ast=[Management.Automation.Language.Parser]::ParseFile((Join-Path $root 'installer\Install-All.ps1'),[ref]$tokens,[ref]$errors)
 Assert ($errors.Count -eq 0) 'Installer syntax must parse'
 $condition=if($Scenario -eq 'camera-off'){'^\$cameraEnabled$'}else{'^\$job\.clear_patients -eq ''1''$'}
 $branch=$ast.FindAll({param($node) $node -is [Management.Automation.Language.IfStatementAst]},$true)|Where-Object {$_.Clauses[0].Item1.Extent.Text -match $condition -and (($Scenario -eq 'camera-off' -and $_.Extent.Text -match 'Agent DVR ornatilmoqda') -or ($Scenario -eq 'cleanup-off' -and $_.Extent.Text -match '\$reportFile='))}|Select-Object -First 1
 Assert ($null -ne $branch) ('Missing explicit opt-in boundary: '+$Scenario)
 $cameraEnabled=$false;$job=[pscustomobject]@{enable_camera='0';clear_patients='0'};$clinicUrl='https://192.168.1.69';$script:opened=@()
 function Step($message){}
 function Start-Process($url){$script:opened+=$url}
 function Agent {throw 'Camera OFF called Agent API'}
 function Invoke-RestMethod {throw 'Unexpected network call'}
 function node.exe {throw 'Cleanup OFF called patient deletion'}
 function SetEnv {throw 'Unexpected environment mutation'}
 & ([scriptblock]::Create($branch.Extent.Text))
 if($Scenario -eq 'camera-off'){Assert ($script:opened.Count -eq 1 -and $script:opened[0] -eq $clinicUrl) 'CRM-only completion must open clinic, not Agent'}
}
if($Scenario -eq 'https'){
 $helper=Join-Path $root 'scripts\Clinic-Caddy-Endpoint.ps1'
 Assert (Test-Path -LiteralPath $helper) 'Missing safe Caddy endpoint planning'
 . $helper
 $original="# keep clinic settings`r`nhttps://192.168.1.70 {`r`n tls internal`r`n reverse_proxy 127.0.0.1:5081`r`n}`r`n"
 $plan=Get-ClinicCaddyPlan -Content $original -ClinicUrl 'https://192.168.1.69'
 Assert ($plan.changed -and $plan.content -eq $original.Replace('https://192.168.1.70','https://192.168.1.69')) 'Only clinic IP header may change'
 $same=Get-ClinicCaddyPlan -Content $plan.content -ClinicUrl 'https://192.168.1.69'
 Assert (-not $same.changed) 'Matching HTTPS endpoint must be unchanged'
 foreach($unsafe in @($original.Replace('tls internal','tls cert.pem key.pem'),($original+"https://other.test { respond ok }`n"),$original.Replace('5081','8080'),("import extra.caddy`n"+$original))){
  $refused=$false;try{Get-ClinicCaddyPlan -Content $unsafe -ClinicUrl 'https://192.168.1.69'|Out-Null}catch{$refused=$true};Assert $refused 'Ambiguous Caddy config must be refused'
 }
}
if($Scenario -eq 'https-backup'){
 . (Join-Path $root 'scripts\Clinic-Caddy-Endpoint.ps1')
 $tmp=Join-Path ([IO.Path]::GetTempPath()) ('dihome-caddy-'+[Guid]::NewGuid())
 $data=Join-Path $tmp 'Caddy';$authority=Join-Path $data 'pki\authorities\local'
 New-Item -ItemType Directory -Path $authority -Force|Out-Null
 $config=Join-Path $tmp 'Caddyfile';$settings=Join-Path $tmp 'settings.json';$fake=Join-Path $tmp 'fake-caddy.cmd'
 $original="https://192.168.1.70 {`r`n tls internal`r`n reverse_proxy 127.0.0.1:5081`r`n}`r`n"
 [IO.File]::WriteAllText((Join-Path $authority 'root.crt'),'original public CA')
 [IO.File]::WriteAllText($fake,"@echo off`r`nif `"%1:%DIHOME_TEST_FAIL%`"==`"validate:validate`" exit /b 1`r`nif `"%1:%DIHOME_TEST_FAIL%`"==`"reload:reload`" exit /b 1`r`nexit /b 0`r`n")
 [IO.File]::WriteAllText($settings,(@{exe=$fake;config=$config;data_root=$data}|ConvertTo-Json))
 $oldData=$env:XDG_DATA_HOME;$oldConfig=$env:XDG_CONFIG_HOME
 try{
  foreach($failure in @('validate','reload','none')){
   [IO.File]::WriteAllText($config,$original,[Text.UTF8Encoding]::new($true));$before=[Convert]::ToBase64String([IO.File]::ReadAllBytes($config))
   $env:DIHOME_TEST_FAIL=$failure;$failed=$false
   try{Set-ClinicCaddyEndpoint -SettingsFile $settings -ClinicUrl 'https://192.168.1.69'}catch{$failed=$true}
   if($failure -eq 'none'){
    Assert (-not $failed) 'Valid endpoint migration should succeed'
    Assert ([IO.File]::ReadAllText($config) -eq $original.Replace('.70 {','.69 {')) 'Only IP site header should change'
    $backups=@(Get-ChildItem -LiteralPath $tmp -Filter 'Caddyfile.before-dihome-*')
    Assert ($backups.Count -ge 1) 'Original Caddyfile backup must exist'
    foreach($backup in $backups){Assert ([Convert]::ToBase64String([IO.File]::ReadAllBytes($backup.FullName)) -eq $before) 'Backup must retain exact original bytes'}
   }else{
    Assert $failed 'Failed external Caddy command must stop migration'
    Assert ([Convert]::ToBase64String([IO.File]::ReadAllBytes($config)) -eq $before) 'Validation/reload failure must preserve exact original config'
   }
   Assert ([IO.File]::ReadAllText((Join-Path $authority 'root.crt')) -eq 'original public CA') 'Original CA must remain unchanged'
   Assert (@(Get-ChildItem -LiteralPath $tmp -Filter '*.candidate-*').Count -eq 0) 'Temporary configs must be removed'
  }
 }finally{$env:XDG_DATA_HOME=$oldData;$env:XDG_CONFIG_HOME=$oldConfig;Remove-Item Env:\DIHOME_TEST_FAIL -ErrorAction SilentlyContinue;Remove-Item -LiteralPath $tmp -Recurse -Force}
}
if($Scenario -eq 'existing-camera'){
 $helper=Join-Path $root 'scripts\Existing-Agent-Camera.ps1';Assert (Test-Path -LiteralPath $helper) 'Missing existing camera attachment helper';. $helper
 $script:requests=@()
 function Invoke-RestMethod {param($Uri,$TimeoutSec,$MaximumRedirection) $script:requests+=[string]$Uri;return @{objectList=@(@{id=1;typeID=2;name='DiHome Reception D15';data=@{connected=$true}},@{id=2;typeID=2;name='Other camera'})}}
 $camera=Get-ExistingAgentCamera -CameraId '1';Assert ($camera.oid -eq '1') 'Must select only requested reception camera'
 Assert ($script:requests.Count -eq 1 -and $script:requests[0] -eq 'http://127.0.0.1:8090/command/getObjects') 'Attachment must only read Agent configuration'
 $failed=$false;try{Get-ExistingAgentCamera -CameraId '99'|Out-Null}catch{$failed=$true};Assert $failed 'Missing camera must be refused without adding another'
}
if($Scenario -eq 'cash-camera'){
 $helper=Join-Path $root 'scripts\Add-Cash-Camera.ps1';Assert (Test-Path $helper) 'Missing automatic D24 setup';. $helper
 $script:added=0;$script:objects=@()
 function Invoke-RestMethod {param($Uri,$TimeoutSec,$MaximumRedirection)
  if($Uri -eq 'http://127.0.0.1:8090/command/getObjects'){return @{objectList=$script:objects}}
  Assert ($Uri -match '/command/addCamera\?') 'Only camera creation is permitted'
  Assert ($Uri -match '2402' -and $Uri -match 'record=0') 'D24 substream must not enable recording'
  $script:added++;$script:objects=@(@{id=8;typeID=2;notes='DiHome managed cash D24'});return @{oid=8}
 }
 $id=Add-ClinicCashCamera -Username admin -Password 'fixture-only';Assert ($id -eq '8') 'Must use actual returned Agent ID'
 $again=Add-ClinicCashCamera -Username admin -Password 'fixture-only';Assert ($again -eq '8' -and $script:added -eq 1) 'Repeated setup must not duplicate cash camera'
}
if($Scenario -eq 'local-rules'){
 $helper=Join-Path $root 'scripts\Install-Local-Camera-Rules.ps1';Assert (Test-Path $helper) 'Missing automatic local person rules';. $helper
 $script:saved=@()
 function Invoke-RestMethod {param($Uri,$Method,$Body,$ContentType,$TimeoutSec,$MaximumRedirection)
  if($Uri -match 'listrules'){return @{rules=@()}}
  Assert ($Uri -eq 'http://127.0.0.1:8090/q/createrule') 'Only local rule API allowed';$rule=$Body|ConvertFrom-Json
  Assert ($rule.then[0].url -eq 'http://127.0.0.1:5081/api/camera/live-events' -and $rule.then[0].images -eq 0 -and $rule.then[0].method -eq 'POST') 'No image or external message task permitted'
  Assert ($rule.then[0].type -eq 'URL' -and $rule.what.event -eq 'objectfound') 'Rule must forward real AI object event, not motion'
  if(-not $rule.preview){$script:saved+=$rule};return @{rule=@{ident='fixture'}}
 }
 Install-LocalCameraRules -CameraIds @('1','2') -Token ('a'*64)
 Assert ($script:saved.Count -eq 2) 'Must configure both camera IDs'
}
if($Scenario -eq 'local-ai'){
 $global:DiHomeTestMemory=8GB;$global:DiHomeTestNetwork=@()
 function Get-CimInstance {return @{TotalPhysicalMemory=$global:DiHomeTestMemory}}
 function icacls.exe {$global:LASTEXITCODE=0}
 function Invoke-RestMethod {param($Uri,$TimeoutSec,$Headers) $global:DiHomeTestNetwork+=$Uri;if($Uri -eq 'http://127.0.0.1:11434/api/tags'){return @{models=@(@{name='qwen2.5vl:7b'})}};throw 'Unexpected external request'}
 $tmp=Join-Path ([IO.Path]::GetTempPath()) ('dihome-local-ai-'+[Guid]::NewGuid())
 try{
  $failed=$false;try{& (Join-Path $root 'scripts\Install-Cash-AI.ps1') -InstallDirectory $tmp|Out-Null}catch{$failed=$true}
  Assert $failed 'Low RAM must report local vision model is unavailable'
  Assert ($global:DiHomeTestNetwork.Count -eq 0) 'Low RAM must not download executables or models'
  $global:DiHomeTestMemory=32GB
  & (Join-Path $root 'scripts\Install-Cash-AI.ps1') -InstallDirectory $tmp|Out-Null
  Assert ($global:DiHomeTestNetwork.Count -eq 2) 'Installed local model should only be checked, not downloaded again'
 }finally{if(Test-Path -LiteralPath $tmp){Remove-Item -LiteralPath $tmp -Recurse -Force}}
}
Write-Output ('PASS '+$Scenario)
