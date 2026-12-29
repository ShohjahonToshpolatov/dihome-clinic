# Only migrate a single internal-TLS DiHome IPv4 site. Never replace the CA.
function Get-ClinicCaddyPlan {
 param([string]$Content,[string]$ClinicUrl)
 $uri=[Uri]$ClinicUrl
 if($uri.Scheme -ne 'https' -or -not $uri.IsDefaultPort -or $uri.AbsolutePath -ne '/' -or $uri.Query -or $uri.Fragment -or $uri.UserInfo){throw 'Caddy setup requires a plain HTTPS clinic URL on port 443.'}
 $target=$uri.Host
 if($Content -match '(?m)^\s*import\s'){throw 'Imported Caddy configuration requires manual review. Nothing changed.'}
 $address=[Net.IPAddress]::None
 if(-not[Net.IPAddress]::TryParse($target,[ref]$address) -or $address.AddressFamily -ne [Net.Sockets.AddressFamily]::InterNetwork){throw 'Automatic Caddy migration supports only a local IPv4 address.'}
 $pattern='(?m)^(?<indent>[ \t]*)(?<address>(?:https://)?(?:\d{1,3}\.){3}\d{1,3})(?<tail>[ \t]*\{[ \t]*(?:#[^\r\n]*)?\r?$)'
 $sites=[regex]::Matches($Content,$pattern)
 # Any named/extra site needs manual review rather than a broad search/replace.
 $headers=[regex]::Matches($Content,'(?m)^[ \t]*[^\s#{}][^\r\n{}]*\{')
 if($sites.Count -ne 1 -or $headers.Count -ne 1 -or $Content -notmatch '(?m)^\s*reverse_proxy\s+(?:127\.0\.0\.1|localhost):5081\s*(?:#[^\r\n]*)?$'){throw 'Caddyfile is not a single DiHome IPv4 site on port 5081. Review it manually; nothing changed.'}
 $old=$sites[0].Groups['address']
 $changed=$old.Value -ne ('https://'+$target) -and $old.Value -ne $target
 if($changed -and $Content -notmatch '(?m)^\s*tls\s+internal\s*(?:#[^\r\n]*)?$'){throw 'Caddy address migration requires the original tls internal configuration. Nothing changed.'}
 $candidate=if($changed){$Content.Substring(0,$old.Index)+'https://'+$target+$Content.Substring($old.Index+$old.Length)}else{$Content}
 return @{changed=$changed;content=$candidate;old_address=$old.Value;url=$ClinicUrl}
}

function Set-ClinicCaddyEndpoint {
 param([string]$SettingsFile,[string]$ClinicUrl)
 $cfg=Get-Content -LiteralPath $SettingsFile -Raw|ConvertFrom-Json
 $original=[IO.File]::ReadAllText($cfg.config)
 $plan=Get-ClinicCaddyPlan -Content $original -ClinicUrl $ClinicUrl
 if(-not $plan.changed){return}
 if(-not(Test-Path -LiteralPath (Join-Path $cfg.data_root 'pki\authorities\local\root.crt'))){throw 'Original Caddy CA is missing. Nothing changed.'}
 $env:XDG_DATA_HOME=Split-Path $cfg.data_root;$env:XDG_CONFIG_HOME=Split-Path $cfg.data_root
 $candidate=$cfg.config+'.candidate-'+[Guid]::NewGuid().ToString('N')
 $backup=$cfg.config+'.before-dihome-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')
 $bytes=[IO.File]::ReadAllBytes($cfg.config)
 Push-Location (Split-Path $cfg.config)
 try{
  [IO.File]::WriteAllText($candidate,$plan.content,[Text.UTF8Encoding]::new($false))
  & $cfg.exe validate --config $candidate --adapter caddyfile
  if($LASTEXITCODE -ne 0){throw 'New Caddy endpoint validation failed. Original configuration was not changed.'}
  [IO.File]::WriteAllBytes($backup,$bytes)
  try{
   [IO.File]::WriteAllText($cfg.config,$plan.content,[Text.UTF8Encoding]::new($false))
   & $cfg.exe reload --config $cfg.config --adapter caddyfile
   if($LASTEXITCODE -ne 0){throw 'Caddy reload failed; original Caddyfile restored. Check the Caddy service/admin endpoint.'}
  }catch{[IO.File]::WriteAllBytes($cfg.config,$bytes);throw}
  Write-Output ('Caddy HTTPS updated: '+$plan.old_address+' -> '+$ClinicUrl+'; backup: '+$backup)
 }finally{Remove-Item -LiteralPath $candidate -Force -ErrorAction SilentlyContinue;Pop-Location}
}
