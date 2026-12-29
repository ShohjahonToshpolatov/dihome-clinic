function Invoke-ClinicLocalBackup {
 param([string]$Owner,[string]$Password,[ValidateRange(1,65535)][int]$Port=5081)
 Add-Type -AssemblyName System.Net.Http
 $handler=[Net.Http.HttpClientHandler]::new();$handler.AllowAutoRedirect=$false;$handler.UseCookies=$false
 $client=[Net.Http.HttpClient]::new($handler);$client.Timeout=[TimeSpan]::FromSeconds(15)
 $base='http://127.0.0.1:'+ $Port
 try{
  $healthReply=$client.GetAsync($base+'/api/health').GetAwaiter().GetResult();$healthReply.EnsureSuccessStatusCode()|Out-Null
  $health=$healthReply.Content.ReadAsStringAsync().GetAwaiter().GetResult()|ConvertFrom-Json
  if(-not $health.ok -or $health.demo -or $health.application -ne 'DiHome Medical Hospital'){throw 'Local production DiHome health check failed.'}
  $body=[Net.Http.StringContent]::new((@{username=$Owner;password=$Password}|ConvertTo-Json),[Text.Encoding]::UTF8,'application/json')
  $reply=$client.PostAsync($base+'/api/login',$body).GetAwaiter().GetResult();$reply.EnsureSuccessStatusCode()|Out-Null
  $login=$reply.Content.ReadAsStringAsync().GetAwaiter().GetResult()|ConvertFrom-Json
  if($login.user.role -ne 'admin' -or $login.user.must_change_password){throw 'An active admin account with completed password change is required.'}
  $cookie=@($reply.Headers.GetValues('Set-Cookie')|Where-Object {$_ -match '^shifo_session='})[0]
  if(-not $cookie){throw 'DiHome login did not issue a session.'}
  # Explicit session transport is restricted to this fixed loopback origin.
  # Browser Secure cookies and server HTTPS configuration are not changed.
  $client.DefaultRequestHeaders.Add('Cookie',$cookie.Split(';')[0]);$client.DefaultRequestHeaders.Add('x-csrf-token',[string]$login.csrf)
  $empty=[Net.Http.StringContent]::new('{}',[Text.Encoding]::UTF8,'application/json')
  $saved=$client.PostAsync($base+'/api/backup',$empty).GetAwaiter().GetResult();$saved.EnsureSuccessStatusCode()|Out-Null
  return ($saved.Content.ReadAsStringAsync().GetAwaiter().GetResult()|ConvertFrom-Json).name
 }finally{$client.Dispose();$handler.Dispose()}
}
