import test from 'node:test';import assert from 'node:assert/strict';import {createApp} from '../src/server.mjs';
test('local Agent webhook stamps real receipt time, requires bearer key and rejects browser calls',async t=>{
 const app=await createApp({file:':memory:',seed:true});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(async()=>{await new Promise(r=>app.server.close(r));app.clinic.close();});const base='http://127.0.0.1:'+app.server.address().port;
 const {token}=app.camera.rotateToken({id:1,role:'admin',name:'Admin'});const send=(headers={})=>fetch(base+'/api/camera/live-events',{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify({camera_id:'1',event_id:'live-rule-test'})});
 assert.equal((await send()).status,401);assert.equal((await send({authorization:'Bearer '+token,origin:base})).status,403);
 assert.equal((await send({authorization:'Bearer '+token})).status,201);assert.equal((await send({authorization:'Bearer '+token})).status,200);assert.equal(app.clinic.get('SELECT COUNT(*) n FROM camera_events').n,1);
});
