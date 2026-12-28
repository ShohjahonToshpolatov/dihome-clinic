import test from 'node:test';import assert from 'node:assert/strict';import {mkdtemp,readFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {existsSync} from 'node:fs';import {execFile} from 'node:child_process';import {promisify} from 'node:util';
test('fresh installer creates an isolated production clinic and refuses to overwrite it',{skip:process.platform!=='win32'},async t=>{
 const script=new URL('../installer/New-Clinic.ps1',import.meta.url);assert.ok(existsSync(script),'fresh installation helper exists');
 const dir=await mkdtemp(join(tmpdir(),'dihome-new-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const args=['-NoProfile','-File',script.pathname.replace(/^\/([A-Z]:)/,'$1'),'-ClinicPath',join(dir,'clinic'),'-OwnerPassword','TestOnly1234!'];
 await promisify(execFile)('powershell.exe',args);const env=await readFile(join(dir,'clinic','.env'),'utf8');assert.match(env,/CLINIC_MODE=production/);assert.match(env,/CLINIC_RECEIPT_PAPER=80/);assert.ok(existsSync(join(dir,'clinic','src','server.mjs')));
 await assert.rejects(()=>promisify(execFile)('powershell.exe',args));assert.equal(await readFile(join(dir,'clinic','.env'),'utf8'),env);
});
