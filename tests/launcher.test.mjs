import test from 'node:test';import assert from 'node:assert/strict';import {existsSync} from 'node:fs';import {execFile} from 'node:child_process';import {promisify} from 'node:util';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';
test('Caddy startup planning retains original config and CA paths without modifying TLS data',{skip:process.platform!=='win32'},async t=>{
 const dir=await mkdtemp(join(tmpdir(),'dihome-ca-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const clinic=join(dir,'clinic'),caddy=join(dir,'bin'),data=join(dir,'Caddy');await mkdir(clinic);await mkdir(caddy);await mkdir(join(data,'pki','authorities','local'),{recursive:true});
 await writeFile(join(clinic,'package.json'),'{}');await writeFile(join(caddy,'caddy.exe'),'not executed in planning');const config=join(caddy,'Caddyfile');await writeFile(config,'https://192.168.1.70 { tls internal }');const crt=join(data,'pki','authorities','local','root.crt');await writeFile(crt,'original test public certificate');
 const script=new URL('../scripts/Install-Caddy-Startup.ps1',import.meta.url).pathname.replace(/^\/([A-Z]:)/,'$1');
 const result=await promisify(execFile)('powershell.exe',['-NoProfile','-File',script,'-ClinicPath',clinic,'-CaddyConfig',config,'-CaddyDataPath',data,'-PlanOnly']);
 const plan=JSON.parse(result.stdout);assert.equal(plan.data_root,data);assert.equal(plan.config,config);assert.equal(await readFile(crt,'utf8'),'original test public certificate');assert.ok(!existsSync(join(clinic,'private')));
});
test('Caddy startup wrapper refuses absent TLS data before registering any task',{skip:process.platform!=='win32'},async()=>{
 const script=new URL('../scripts/Install-Caddy-Startup.ps1',import.meta.url);assert.ok(existsSync(script),'Caddy startup installer exists');
 await assert.rejects(()=>promisify(execFile)('powershell.exe',['-NoProfile','-File',script.pathname.replace(/^\/([A-Z]:)/,'$1'),'-ClinicPath','C:\missing-dihome-fixture','-CaddyConfig','C:\missing-caddy-fixture\Caddyfile']),/Caddy|clinic|DiHome/);
});
