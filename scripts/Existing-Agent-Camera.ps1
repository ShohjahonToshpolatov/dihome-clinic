function Get-ExistingAgentCamera {
 param([string]$CameraId='1')
 if($CameraId -notmatch '^[1-9][0-9]{0,8}$'){throw 'Existing Agent camera ID must be a positive number.'}
 # Read only: no RTSP credentials, addCamera, AI settings, recording or license changes.
 $reply=Invoke-RestMethod -Uri 'http://127.0.0.1:8090/command/getObjects' -TimeoutSec 10 -MaximumRedirection 0
 $found=@($reply.objectList|Where-Object {[string]$_.id -eq $CameraId -and $_.typeID -eq 2})
 if($found.Count -ne 1){throw 'Existing reception camera not found in Agent DVR. Check its ID; no camera was added.'}
 return @{oid=$CameraId;name=[string]$found[0].name}
}
