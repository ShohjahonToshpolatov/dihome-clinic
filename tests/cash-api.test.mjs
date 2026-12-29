import test from 'node:test';import assert from 'node:assert/strict';import {createApp} from '../src/server.mjs';
test('cash AI routes require owner session and CSRF; keys never appear in state',async t=>{
 const app=await createApp({file:':memory:',seed:true});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(async()=>{await new Promise(r=>app.server.close(r));app.clinic.close();});const base='http://127.0.0.1:'+app.server.address().port;
 assert.equal((await fetch(base+'/api/cash-ai')).status,401);
 async function login(username){const r=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:'Demo2026!'})});const body=await r.json();return {cookie:r.headers.get('set-cookie').split(';')[0],'x-csrf-token':body.csrf,'content-type':'application/json'};}
 const reception=await login('reception');assert.equal((await fetch(base+'/api/cash-ai',{headers:reception})).status,403);
 const owner=await login('admin');assert.equal((await fetch(base+'/api/cash-ai',{headers:owner})).status,200);
 const secret='test-key-do-not-echo';assert.equal((await fetch(base+'/api/cash-ai/secrets',{method:'POST',headers:owner,body:JSON.stringify({openai:secret})})).status,200);
 const state=await (await fetch(base+'/api/cash-ai',{headers:owner})).text();assert.ok(!state.includes(secret));assert.equal(JSON.parse(state).credentials.openai,true);
 assert.equal((await fetch(base+'/api/cash-ai/config',{method:'POST',headers:owner,body:JSON.stringify({enabled:true,cameras:{'1':{x:0,y:0,w:.6,h:.6}}})})).status,200);
 const token=app.camera.rotateToken({id:1,role:'admin',name:'Admin'}).token;
 await fetch(base+'/api/camera/live-events',{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body:JSON.stringify({camera_id:'1',event_id:'cash-trigger'})});
 assert.equal(app.clinic.get('SELECT COUNT(*) n FROM cash_ai_jobs').n,1);
});
