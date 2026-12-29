function Add-ClinicCashCamera {
 param([string]$Username,[string]$Password)
 if(-not $Username -or -not $Password){throw 'D24 setup requires recorder username and password in the installer.'}
 $objects=Invoke-RestMethod -Uri 'http://127.0.0.1:8090/command/getObjects' -TimeoutSec 10 -MaximumRedirection 0
 $existing=@($objects.objectList|Where-Object {$_.typeID -eq 2 -and $_.notes -eq 'DiHome managed cash D24'})
 if($existing.Count -gt 1){throw 'Multiple managed D24 cameras found. Nothing changed.'}
 if($existing.Count -eq 1){return [string]$existing[0].id}
 $parameters=@{name='DiHome Kassa D24';substream='rtsp://192.168.1.155:554/Streaming/Channels/2402';mainstream='rtsp://192.168.1.155:554/Streaming/Channels/2402';username=$Username;password=$Password;alerts=1;record=0;raw=1;fps=5;notes='DiHome managed cash D24'}
 $query=($parameters.GetEnumerator()|ForEach-Object {[Uri]::EscapeDataString($_.Key)+'='+[Uri]::EscapeDataString([string]$_.Value)}) -join '&'
 try{$reply=Invoke-RestMethod -Uri ('http://127.0.0.1:8090/command/addCamera?'+$query) -TimeoutSec 20 -MaximumRedirection 0}catch{throw 'D24 camera creation failed. Check Agent DVR locally; recorder settings were not modified.'}
 if($reply.error -or [string]$reply.oid -notmatch '^[1-9][0-9]*$'){throw 'Agent did not return a valid D24 camera ID.'}
 return [string]$reply.oid
}
