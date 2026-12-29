import test from 'node:test';import assert from 'node:assert/strict';import {createServer} from 'node:http';import {execFile} from 'node:child_process';import {promisify} from 'node:util';import {existsSync} from 'node:fs';import {fileURLToPath} from 'node:url';
test('installer backs up through loopback even when clinic issues Secure session cookies',{skip:process.platform!=='win32'},async t=>{
 const helper=fileURLToPath(new URL('../scripts/Clinic-Local-Backup.ps1',import.meta.url));assert.ok(existsSync(helper),'Loopback backup helper must exist');let backedUp=false;
 const server=createServer((req,res)=>{
  res.setHeader('Content-Type','application/json');
  if(req.url==='/api/login'){res.setHeader('Set-Cookie','shifo_session=local-test; Path=/; Secure; HttpOnly');res.end(JSON.stringify({user:{role:'admin',must_change_password:false},csrf:'test-csrf'}));}
  else if(req.url==='/api/health')res.end(JSON.stringify({ok:true,application:'DiHome Medical Hospital',demo:false}));
  else if(req.url==='/api/backup'&&req.headers.cookie==='shifo_session=local-test'&&req.headers['x-csrf-token']==='test-csrf'){backedUp=true;res.end(JSON.stringify({name:'test-backup.sqlite'}));}
  else{res.statusCode=401;res.end('{}');}
 });await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>new Promise(r=>server.close(r)));
 const ps=". '"+helper.replaceAll("'","''")+"'; Invoke-ClinicLocalBackup -Owner admin -Password TestOnly -Port "+server.address().port;
 const {stdout}=await promisify(execFile)('powershell.exe',['-NoProfile','-Command',ps]);assert.ok(backedUp);assert.match(stdout,/test-backup.sqlite/);
});
