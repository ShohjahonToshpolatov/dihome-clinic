function Install-LocalCameraRules {
 param([string[]]$CameraIds,[string]$Token)
 if($Token -notmatch '^[a-f0-9]{64}$'){throw 'Local camera key is invalid.'}
 $plans=@()
 foreach($id in $CameraIds|Select-Object -Unique){
  if($id -notmatch '^[1-9][0-9]{0,8}$'){throw 'Camera ID is invalid.'}
  $plan=@{origin='dihome-local-person-v1';instruction=('DiHome local person event camera '+$id);devices=@(@{ot=2;oid=[int]$id});what=@{event='objectfound';tags=@('person')};then=@(@{type='URL';url='http://127.0.0.1:5081/api/camera/live-events';images=0;authorization=('Bearer '+$Token);method='POST';headers='Content-Type: application/json';body=(@{camera_id=$id;event_id=('dihome-rule-'+$id+'-{DATE}-{TIME}')}|ConvertTo-Json -Compress)});guards=@{cooldown=30};preview=$true}
  $preview=Invoke-RestMethod -Uri 'http://127.0.0.1:8090/q/createrule' -Method Post -ContentType 'application/json' -Body ($plan|ConvertTo-Json -Depth 10) -TimeoutSec 15 -MaximumRedirection 0
  if($preview.error -or -not $preview.rule){throw ('Camera '+$id+' AI rule validation failed. Check Internal model, person Find selection and enabled camera. No new rule saved.')}
  $plans+=$plan
 }
 $previous=Invoke-RestMethod -Uri 'http://127.0.0.1:8090/q/listrules' -TimeoutSec 10 -MaximumRedirection 0
 foreach($old in @($previous.rules|Where-Object {$_.origin -eq 'dihome-local-person-v1'})){
  Invoke-RestMethod -Uri ('http://127.0.0.1:8090/q/deleterule?ident='+[Uri]::EscapeDataString($old.ident)) -TimeoutSec 10 -MaximumRedirection 0|Out-Null
 }
 foreach($plan in $plans){
  $plan.preview=$false
  $saved=Invoke-RestMethod -Uri 'http://127.0.0.1:8090/q/createrule' -Method Post -ContentType 'application/json' -Body ($plan|ConvertTo-Json -Depth 10) -TimeoutSec 15 -MaximumRedirection 0
  if($saved.error -or -not $saved.rule){throw 'Local AI rule was not saved. Setup is incomplete; retry after checking Agent.'}
 }
 Write-Output 'Local person rules saved. Images=0; no email, push or cloud task. Test a real person before handover.'
}
