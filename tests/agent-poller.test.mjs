import test from 'node:test';
import assert from 'node:assert/strict';
import {Clinic} from '../src/clinic.mjs';
import {CameraMonitor} from '../src/camera.mjs';
test('Agent polling imports only person alerts and deduplicates without Actions',async()=>{
 const module=await import('../src/agent-poller.mjs').catch(()=>({}));assert.equal(typeof module.AgentPoller,'function');
 const c=new Clinic({seed:false,now:(()=>{const time=new Date();return ()=>time;})()});try{const monitor=new CameraMonitor(c);const poller=new module.AgentPoller(monitor,{enabled:true,fetcher:async url=>({ok:true,json:async()=>url.includes('getalerts')?{alerts:[{ot:2,oid:1,id:10,tags:'person',utc:c.stamp()},{ot:2,oid:1,id:11,tags:'motion',utc:c.stamp()}]}:{data:{connected:true}}})});
 await poller.tick();await poller.tick();assert.equal(c.get("SELECT COUNT(*) n FROM camera_events WHERE type='person'").n,1);
 }finally{c.close();}
});

test('Agent polling understands Russian person tags and ignores other cameras and motion',async()=>{
 const {AgentPoller}=await import('../src/agent-poller.mjs');const c=new Clinic({seed:false});try{
  const monitor=new CameraMonitor(c);const alerts=[{ot:2,oid:1,id:1,tags:'человек',utc:c.stamp()},{ot:2,oid:1,id:2,tags:['Человек','ноутбук'],utc:c.stamp()},{ot:2,oid:2,id:3,tags:'человек',utc:c.stamp()},{ot:2,oid:1,id:4,tags:'motion',utc:c.stamp()}];
  const poller=new AgentPoller(monitor,{enabled:true,fetcher:async()=>({ok:true,json:async()=>({alerts})})});await poller.tick();await poller.tick();assert.equal(c.get('SELECT COUNT(*) n FROM camera_events').n,2);
 }finally{c.close();}
});
