param([Parameter(Mandatory=$true)][string]$ClinicPath,[Parameter(Mandatory=$true)][string]$ClinicUrl,[switch]$Caddy,[string]$LauncherExe)
$ErrorActionPreference='Stop'
$dir=Join-Path $env:ProgramData 'DiHomeLauncher';New-Item -ItemType Directory -Path $dir -Force|Out-Null
& icacls.exe $dir '/inheritance:r' '/grant:r' '*S-1-5-18:(OI)(CI)F' '*S-1-5-32-544:(OI)(CI)F'|Out-Null
if($LASTEXITCODE -ne 0){throw 'Could not protect launcher state.'}
[IO.File]::WriteAllText((Join-Path $dir 'state.json'),(@{clinic=$ClinicPath;url=$ClinicUrl;caddy=[bool]$Caddy;version='0.13.0'}|ConvertTo-Json),[Text.UTF8Encoding]::new($false))
$network=Get-NetIPConfiguration|Where-Object {$_.IPv4DefaultGateway}|ForEach-Object {
 $adapter=Get-NetAdapter -InterfaceIndex $_.InterfaceIndex
 [pscustomobject]@{Adapter=$adapter.Name;MAC=$adapter.MacAddress;IPv4=($_.IPv4Address.IPAddress -join ',');Gateway=$_.IPv4DefaultGateway.NextHop;ClinicURL=$ClinicUrl}
}
$network|Format-List|Out-String|Set-Content -LiteralPath (Join-Path $dir 'Network-info.txt') -Encoding UTF8
Write-Output ('Router DHCP reservation uchun IP/MAC: '+(Join-Path $dir 'Network-info.txt'))
if($LauncherExe -and (Test-Path -LiteralPath $LauncherExe)){
 $installed=Join-Path $ClinicPath 'DiHome.exe'
 if([IO.Path]::GetFullPath($LauncherExe) -ne [IO.Path]::GetFullPath($installed)){Copy-Item -LiteralPath $LauncherExe -Destination $installed -Force}
 $desktop=[Environment]::GetFolderPath('CommonDesktopDirectory');$shell=New-Object -ComObject WScript.Shell
 foreach($item in @(@{name='DiHome';args=''},@{name='DiHome-Sozlash';args='/setup'})){
  $shortcut=$shell.CreateShortcut((Join-Path $desktop ($item.name+'.lnk')));$shortcut.TargetPath=$installed;$shortcut.Arguments=$item.args;$shortcut.WorkingDirectory=$ClinicPath;$shortcut.Save()
 }
}
