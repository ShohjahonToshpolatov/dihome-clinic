param([Parameter(Mandatory=$true)][string]$ClinicPath,[Parameter(Mandatory=$true)][string]$OwnerPassword)
$ErrorActionPreference='Stop'
$target=[IO.Path]::GetFullPath($ClinicPath)
if(Test-Path -LiteralPath $target){if(@(Get-ChildItem -LiteralPath $target -Force).Count){throw 'New installation requires an EMPTY folder. Existing files were not changed.'}}
if($OwnerPassword.Length -lt 12 -or $OwnerPassword.Length -gt 128 -or $OwnerPassword -match '[\r\n"\x27\\]'){throw 'Use a 12-128 character password without quotes, backslash or newlines.'}
$source=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
New-Item -ItemType Directory -Path $target -Force|Out-Null
foreach($name in @('src','public','scripts','docs','package.json','package-lock.json','Start-Clinic.cmd','Start-Clinic.ps1','.env.example')){Copy-Item -LiteralPath (Join-Path $source $name) -Destination $target -Recurse -Force}
$configuration=@('CLINIC_MODE=production',('CLINIC_DB_FILE='+((Join-Path $target 'data\clinic-live.sqlite').Replace('\','/'))),('CLINIC_OWNER_PASSWORD="'+$OwnerPassword+'"'),'CLINIC_RECEIPT_PAPER=80','HOST=127.0.0.1','PORT=5081')
[IO.File]::WriteAllLines((Join-Path $target '.env'),$configuration,[Text.UTF8Encoding]::new($false))
Write-Output 'New clinic source prepared. First login: admin. Database initializes on first startup.'
