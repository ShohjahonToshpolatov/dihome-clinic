import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.mjs';
import * as serverModule from '../src/server.mjs';
import { resolve } from 'node:path';
import { Clinic } from '../src/clinic.mjs';
import { CameraMonitor } from '../src/camera.mjs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';

test('camera events, keys and review survive database restart without duplicate notifications',()=>{
  const directory=mkdtempSync(resolve(tmpdir(),'dihome-camera-'));
  const file=resolve(directory,'live.sqlite'),actor={id:1,role:'admin',name:'Owner'};
  let c;
  try{
    c=new Clinic({file,seed:false,now:()=>new Date('2026-12-26T07:00:00Z')});
    let monitor=new CameraMonitor(c);const {token}=monitor.rotateToken(actor);
    monitor.ingest({event_id:'restart-test',camera_id:'1',type:'person',occurred_at:c.stamp()});c.close();c=null;
    c=new Clinic({file,seed:false,now:()=>new Date('2026-12-26T07:11:00Z')});monitor=new CameraMonitor(c);
    monitor.authenticate('Bearer '+token);const event=monitor.list(actor).events[0];assert.equal(event.status,'needs_review');
    monitor.review({id:event.id,status:'confirmed',note:'Restart verification'},actor);monitor.process();
    assert.equal(c.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='camera_review'").n,1);
    c.close();c=null;c=new Clinic({file,seed:false});monitor=new CameraMonitor(c);
    assert.equal(monitor.list(actor).events[0].note,'Restart verification');
  }finally{c?.close();rmSync(directory,{recursive:true,force:true});}
});

test('deployment can explicitly select its existing database instead of silently using another file',()=>{
  assert.equal(typeof serverModule.defaultDatabaseFile,'function');
  assert.equal(serverModule.defaultDatabaseFile(true,'C:/Clinic/data/clinic-counter-live.sqlite'),resolve('C:/Clinic/data/clinic-counter-live.sqlite'));
  assert.match(serverModule.defaultDatabaseFile(true,''),/clinic-live\.sqlite$/);
});

test('camera monitoring: authenticated ingest, delayed review, candidates and owner decisions', async t => {
  let clock = new Date('2026-12-26T07:00:00Z');
  const app = await createApp({file:':memory:', seed:true, now:()=>clock});
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  t.after(async()=>{await new Promise(r=>app.server.close(r));app.clinic.close();});
  const base='http://127.0.0.1:'+app.server.address().port;
  const login=async username=>{
    const r=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:'Demo2026!'})});
    const d=await r.json();return {'content-type':'application/json',cookie:r.headers.get('set-cookie').split(';')[0],'x-csrf-token':d.csrf};
  };
  const owner=await login('admin'), cashier=await login('cashier');
  clock=new Date(+clock+300000); // Seed records predate the reception observation window.
  const get=(path,h=owner)=>fetch(base+'/api/'+path,{headers:h});
  const post=(path,d,h=owner)=>fetch(base+'/api/'+path,{method:'POST',headers:h,body:JSON.stringify(d)});
  assert.equal((await get('camera')).status,200,'camera owner dashboard exists');
  assert.equal((await get('camera',cashier)).status,403);
  assert.equal((await post('camera/config',{agent_url:'http://127.0.0.1:8090',camera_id:'1',name:'Reception',wait_minutes:2})).status,200);
  const token=(await(await post('camera/token',{})).json()).token;
  assert.match(token,/^[a-f0-9]{64}$/);
  const hook={'content-type':'application/json',authorization:'Bearer '+token};
  const event={event_id:'first',camera_id:'1',type:'person',occurred_at:clock.toISOString()};
  assert.equal((await post('camera/events',event,{'content-type':'application/json'})).status,401);
  const inserted=await post('camera/events',event,hook);assert.equal(inserted.status,201);assert.ok(Number.isSafeInteger((await inserted.json()).id));
  assert.equal((await post('camera/events',event,hook)).status,200,'retry is idempotent');
  assert.equal((await post('camera/events',{...event,type:'offline'},hook)).status,409,'same ID with altered payload is rejected');
  assert.equal((await post('camera/events',{...event,event_id:'unknown',camera_id:'7'},hook)).status,400);
  assert.equal((await post('camera/events',{...event,event_id:'future',occurred_at:'2027-01-01T00:00:00Z'},hook)).status,400);
  let d=await(await get('camera')).json();
  assert.equal(d.events.length,1);assert.equal(d.events[0].status,'pending');
  assert.ok(!JSON.stringify(await(await get('state',cashier)).json()).includes(token));
  assert.ok(!JSON.stringify(d).includes(token));
  clock=new Date(+clock+121000);
  d=await(await get('camera')).json();
  assert.equal(d.events[0].status,'needs_review');
  const ownerState=await(await get('state')).json();assert.equal(ownerState.camera_summary.no_registration,1);assert.equal(ownerState.camera_summary.recent[0].occurred_at,event.occurred_at);
  assert.equal((await(await get('state',cashier)).json()).camera_summary,undefined,'reception warnings remain owner-only');
  assert.equal(app.clinic.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='camera_review'").n,1);
  const notice=app.clinic.get("SELECT * FROM crm_notifications WHERE kind='camera_review'");
  assert.equal(JSON.parse(notice.details).occurred_at,event.occurred_at,'owner notification retains actual event time');
  await get('camera');
  assert.equal(app.clinic.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='camera_review'").n,1);
  const id=d.events[0].id;
  assert.equal((await post('camera/review',{id,status:'dismissed',note:''})).status,400);
  assert.equal((await post('camera/review',{id,status:'dismissed',note:'Hamroh ekan'},cashier)).status,403);
  assert.equal((await post('camera/review',{id,status:'dismissed',note:'Hamroh ekan'})).status,200);
  assert.equal(app.clinic.get('SELECT status FROM camera_events WHERE id=?',id).status,'dismissed');
  clock=new Date(+clock+600000);
  await post('camera/events',{...event,event_id:'second',occurred_at:clock.toISOString()},hook);
  app.clinic.run("INSERT INTO payments(patient_id,amount,kind,method,request_id,created_at,actor_id) VALUES(1,100000,'payment','cash','camera-candidate',?,1)",clock.toISOString());
  clock=new Date(+clock+121000);
  d=await(await get('camera')).json();
  assert.equal(d.events[0].status,'needs_review','nearby payment never automatically proves identity');
  assert.equal(d.events[0].candidates.filter(c=>c.kind==='payment').length,1);
  assert.equal((await post('camera/events',{...event,event_id:'offline',type:'offline',occurred_at:clock.toISOString()},hook)).status,201);
  d=await(await get('camera')).json();assert.equal(d.camera.connection,'offline');
  await post('camera/token',{});
  assert.equal((await post('camera/events',{...event,event_id:'revoked'},hook)).status,401);
  const csv=await get('camera/export');assert.equal(csv.status,200);assert.match(await csv.text(),/Hamroh ekan/);
  assert.equal((await fetch(base+'/camera-ui.mjs')).status,200);
});
