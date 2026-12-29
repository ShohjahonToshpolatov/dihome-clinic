import test from 'node:test';
import assert from 'node:assert/strict';
import {Clinic} from '../src/clinic.mjs';
import {CameraMonitor} from '../src/camera.mjs';
const actor={id:1,role:'admin',name:'Admin'};
function fixture(t){let time=new Date('2026-12-29T09:00:00Z');const c=new Clinic({seed:true,now:()=>time});t.after(()=>c.close());time=new Date(+time+300000);const camera=new CameraMonitor(c);camera.configure({agent_url:'http://127.0.0.1:8090',camera_id:'1',name:'Reception D15',wait_minutes:10},actor);return{c,camera,advance:ms=>{time=new Date(+time+ms);},event:()=>{camera.ingest({event_id:'registration-test',camera_id:'1',type:'person',occurred_at:c.stamp()});return camera.list(actor).events[0];}};}
test('missing registration is reported only after the waiting window and keeps event timestamp',t=>{
 const f=fixture(t),event=f.event();assert.equal(event.assessment?.code,'waiting');f.advance(600001);
 const row=f.camera.list(actor).events[0];assert.equal(row.assessment.code,'no_registration');assert.equal(row.status,'needs_review');
 assert.equal(row.assessment.window_to,event.due_at);assert.match(row.assessment.message,/bemor.*qabul/i);
 const notice=f.c.get("SELECT * FROM crm_notifications WHERE kind='camera_review'");const details=JSON.parse(notice.details);
 assert.equal(details.occurred_at,event.occurred_at);assert.equal(details.assessment,'no_registration');assert.match(notice.title,/yozuv.*topilmadi/i);
 f.camera.process();assert.equal(f.c.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='camera_review'").n,1);
});
test('a payment alone cannot count as reception registration',t=>{
 const f=fixture(t);f.event();f.c.run("INSERT INTO payments(patient_id,amount,kind,method,request_id,created_at,actor_id) VALUES(1,1000,'payment','cash','reception-payment-only',?,1)",f.c.stamp());f.advance(600001);
 const row=f.camera.list(actor).events[0];assert.equal(row.assessment?.code,'no_registration');assert.ok(row.candidates.some(c=>c.kind==='payment'));
});
test('new patient within the window is a candidate, never an automatic identity match',t=>{
 const f=fixture(t);f.event();f.advance(120000);f.c.run("INSERT INTO patients(chart_number,name,sex,created_at) VALUES('DH-LOCAL','LOCAL TEST','male',?)",f.c.stamp());f.advance(480001);
 const row=f.camera.list(actor).events[0];assert.equal(row.assessment?.code,'registration_nearby');assert.equal(row.status,'needs_review');assert.ok(row.candidates.some(c=>c.kind==='patient'));
 assert.equal(f.c.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='camera_review'").n,0,'Nearby registration does not trigger a missing-registration notice');
});
test('new appointment for an existing patient counts, but a late entry stays outside the fixed window',t=>{
 const f=fixture(t);f.event();f.advance(600001);const row=f.camera.list(actor).events[0];assert.equal(row.assessment?.code,'no_registration');
 f.c.run("INSERT INTO appointments(patient_id,doctor_id,start_at,end_at,created_at) VALUES(1,3,?,?,?)",f.c.stamp(),new Date(+f.c.now()+1800000).toISOString(),f.c.stamp());
 assert.equal(f.camera.list(actor).events[0].assessment.code,'no_registration');
 f.c.run("INSERT INTO appointments(patient_id,doctor_id,start_at,end_at,created_at) VALUES(1,3,?,?,?)",f.c.stamp(),new Date(+f.c.now()+1800000).toISOString(),new Date(+f.c.now()-300000).toISOString());
 assert.equal(f.camera.list(actor).events[0].assessment.code,'registration_nearby');
});
