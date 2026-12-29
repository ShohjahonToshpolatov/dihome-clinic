param([Parameter(Mandatory=$true)][string]$InstallDirectory)
$ErrorActionPreference='Stop'
$env:OLLAMA_HOST='127.0.0.1:11434'
$env:OLLAMA_MODELS=Join-Path $InstallDirectory 'models'
$env:OLLAMA_NO_CLOUD='1'
& (Join-Path $InstallDirectory 'ollama.exe') serve *> (Join-Path $InstallDirectory 'service.log')
exit $LASTEXITCODE
