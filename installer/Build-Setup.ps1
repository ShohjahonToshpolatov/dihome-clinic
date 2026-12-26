param([Parameter(Mandatory=$true)][string]$OutputPath)
$ErrorActionPreference='Stop'
$root=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$build=Join-Path $PSScriptRoot 'build';New-Item -ItemType Directory -Path $build -Force|Out-Null
$zipPath=Join-Path $build 'payload.zip'
if(Test-Path $zipPath){Remove-Item -LiteralPath $zipPath}
Add-Type -AssemblyName System.IO.Compression.FileSystem
Add-Type -AssemblyName System.IO.Compression
Push-Location $root
try{
 $files=@(& git ls-files -co --exclude-standard)|Sort-Object -Unique
 $archive=[IO.Compression.ZipFile]::Open($zipPath,[IO.Compression.ZipArchiveMode]::Create)
 try{foreach($name in $files){if($name -match '^installer/build/' -or $name -match '\.exe$'){continue};if($name -eq 'installer/Install-All.ps1'){$entry=$archive.CreateEntry($name);$writer=New-Object IO.StreamWriter($entry.Open(),([Text.UTF8Encoding]::new($true)));try{$writer.Write([IO.File]::ReadAllText((Join-Path $root $name)))}finally{$writer.Dispose()}}else{[IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,(Join-Path $root $name),$name)|Out-Null}}}finally{$archive.Dispose()}
}finally{Pop-Location}
$compiler=Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /target:winexe /platform:x64 /optimize+ ('/out:'+$OutputPath) ('/win32manifest:'+(Join-Path $PSScriptRoot 'setup.manifest')) ('/resource:'+$zipPath+',payload.zip') /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.Web.Extensions.dll /reference:System.IO.Compression.dll /reference:System.IO.Compression.FileSystem.dll (Join-Path $PSScriptRoot 'Setup.cs')
if($LASTEXITCODE -ne 0){throw 'Setup build failed'}
Write-Output ('Built '+$OutputPath)
