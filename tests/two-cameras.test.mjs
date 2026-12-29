import test from 'node:test';import assert from 'node:assert/strict';import {Clinic} from '../src/clinic.mjs';import {CameraMonitor} from '../src/camera.mjs';import {AgentPoller} from '../src/agent-poller.mjs';
test('two cameras retain distinct roles and cash presence never alleges payment or theft',async()=>{
 const c=new Clinic({seed:false});try{const m=new CameraMonitor(c);m.configure({agent_url:'http://127.0.0.1:8090',camera_id:'1',name:'Reception D15',cash_camera_id:'2',wait_minutes:5},{id:1,role:'admin',name:'Admin'});
 const p=new AgentPoller(m,{enabled:true,fetcher:async()=>({ok:true,json:async()=>({alerts:[{ot:2,oid:1,id:11,tags:'person',utc:c.stamp()},{ot:2,oid:2,id:12,tags:'человек',utc:c.stamp()},{ot:2,oid:3,id:13,tags:'person',utc:c.stamp()}]})})});await p.tick();const rows=m.list({role:'admin'}).events;assert.equal(rows.length,2);const cash=rows.find(e=>e.camera_id==='2');assert.equal(cash.camera_role,'cash');assert.equal(cash.status,'system');assert.equal(cash.assessment.code,'cash_activity');assert.equal(cash.assessment.payment_verified,false);assert.match(cash.camera_name,/D24/);
 }finally{c.close();}
});

