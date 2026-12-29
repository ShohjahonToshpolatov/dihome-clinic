import test from 'node:test';
import assert from 'node:assert/strict';
import {Clinic} from '../src/clinic.mjs';
import {CameraMonitor} from '../src/camera.mjs';
import {CashMonitor,validateAnalysis} from '../src/cash-ai.mjs';
const owner={id:1,role:'admin',name:'Admin'};
const evidence={event_type:'cash_to_pocket',cash_visible:true,destination_visible:true,sequence_complete:true,confidence:0.92,description:'Banknotes visibly move into a pocket.',requires_review:true};
function fixture(){let time=new Date('2026-12-29T10:00:00Z');const c=new Clinic({seed:false,now:()=>time});const camera=new CameraMonitor(c);camera.configure({agent_url:'http://127.0.0.1:8090',camera_id:'1',cash_camera_id:'2',name:'Reception',wait_minutes:5},owner);const m=new CashMonitor(c,camera);return {c,m,advance:s=>time=new Date(+time+s*1000)};}
test('invalid model output and incomplete pocket claims cannot become high priority',()=>{
 assert.throws(()=>validateAnalysis({...evidence,confidence:2}));
 assert.throws(()=>validateAnalysis({...evidence,unknown:'field'}));
 assert.equal(validateAnalysis({...evidence,cash_visible:false}).event_type,'uncertain');
 assert.equal(validateAnalysis({...evidence,sequence_complete:false}).event_type,'uncertain');
});
test('local defaults, required ROI and external consent are enforced',()=>{const {c,m}=fixture();try{
 assert.equal(m.state(owner).config.provider,'ollama');
 assert.throws(()=>m.configure({enabled:true},owner));
 assert.throws(()=>m.configure({provider:'openai',external_consent:false},owner));
 assert.throws(()=>m.state({role:'reception'}));
 assert.throws(()=>m.configure({provider:'ollama',endpoint:'http://evil.example'},owner));
}finally{c.close();}});
test('cash event is correlated after the window; card payment is not a cash match',()=>{const {c,m,advance}=fixture();try{
 const patient=c.createPatient({name:'Sinov',sex:'other'},owner);
 c.run("INSERT INTO payments(patient_id,amount,kind,method,request_id,created_at,actor_id) VALUES(?,50000,'payment','card','card-only',?,1)",patient.id,c.stamp());
 m.record({event_id:'cash-only',camera_id:'1',occurred_at:c.stamp(),analysis:{...evidence,event_type:'cash_received'}});
 advance(301);m.process();let event=m.state(owner).events[0];assert.equal(event.correlation.code,'no_cash_record');assert.equal(event.priority,'medium');assert.equal(event.correlation.payments[0].method,'card');
 assert.equal(event.correlation.identity_verified,false);
}finally{c.close();}});
test('high priority stays a review finding, deduplicates, and cannot be hidden by reception',()=>{const {c,m,advance}=fixture();try{
 const stamp=c.stamp();const first=m.record({event_id:'sequence-1',camera_id:'1',occurred_at:stamp,analysis:evidence});
 assert.equal(m.record({event_id:'sequence-1',camera_id:'1',occurred_at:stamp,analysis:evidence}).duplicate,true);
 assert.equal(m.state(owner).events[0].priority,'high');
 assert.throws(()=>m.review({id:first.id,status:'normal',note:'test'},{role:'reception'}));
 advance(301);m.process();assert.equal(m.state(owner).events[0].correlation.code,'no_cash_record');
 assert.equal(c.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='cash_ai_review'").n,1);
 m.process();assert.equal(c.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='cash_ai_review'").n,1);
 m.review({id:first.id,status:'false_positive',note:'Video tekshirildi'},owner);
 assert.equal(m.state(owner).events[0].status,'false_positive');
}finally{c.close();}});
test('normal observations do not create alerts and nearby cash does not verify identity',()=>{const {c,m,advance}=fixture();try{
 m.record({event_id:'normal',camera_id:'1',occurred_at:c.stamp(),analysis:{...evidence,event_type:'normal_activity',cash_visible:false}});
 advance(301);m.process();assert.equal(c.get("SELECT COUNT(*) n FROM crm_notifications WHERE kind='cash_ai_review'").n,0);
 assert.equal(m.state(owner).events[0].priority,'low');
}finally{c.close();}});
