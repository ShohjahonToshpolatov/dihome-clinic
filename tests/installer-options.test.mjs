import test from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {fileURLToPath} from 'node:url';
const run=promisify(execFile);
for(const scenario of ['form','camera-off','cleanup-off','https','https-backup','existing-camera','cash-camera','local-rules','local-ai'])test('Windows installer: '+scenario,{skip:process.platform!=='win32'},async()=>{
 const {stdout}=await run('powershell.exe',['-NoProfile','-STA','-File',fileURLToPath(new URL('./windows/installer-options.ps1',import.meta.url)),'-Scenario',scenario],{timeout:60000,maxBuffer:1024*1024});
 assert.match(stdout,/PASS/);
});
