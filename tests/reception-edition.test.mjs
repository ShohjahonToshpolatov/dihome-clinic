import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../src/server.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const pw='CounterTestOwner!2026',cashierPw='CounterTestCashier!2026';
async function login(base,username,password){
  const r=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password})});
  const data=await r.json();
  return {status:r.status,data,headers:{'content-type':'application/json',cookie:r.headers.get('set-cookie')?.split(';')[0]||'','x-csrf-token':data.csrf||''}};
}
async function req(base,a,path,data){
  const r=await fetch(base+'/api/'+path,{headers:a.headers,...(data===undefined?{}:{method:'POST',body:JSON.stringify(data)})});
  return {status:r.status,data:await r.json()};
}
test('reception edition starts clean, allows only two login roles and protects all saved records',async t=>{
  const dir=mkdtempSync(join(tmpdir(),'dihome-counter-')), file=join(dir,'live.sqlite');
  let app=await createApp({production:true,counterOnly:true,file,ownerPassword:pw,now:()=>new Date('2026-12-21T07:00:00Z'),backupDir:join(dir,'backups')});
  await new Promise(r=>app.server.listen(0,'127.0.0.1',r));
  const base='http://127.0.0.1:'+app.server.address().port;
  t.after(async()=>{if(app.server.listening)await new Promise(r=>app.server.close(r));if(app.clinic)app.clinic.close();rmSync(dir,{recursive:true,force:true});});
  const owner=await login(base,'admin',pw);
  assert.equal(owner.status,200);
  const state=(await req(base,owner,'state')).data;
  assert.equal(state.counter_only,true);
  assert.equal(state.users.length,1);
  assert.equal(state.patients.length,0);
  assert.equal(state.payments.length,0);
  const doctor=await req(base,owner,'users',{username:'profile_doc',name:'Test Doctor',role:'doctor',department_code:'lor',password:'IgnoredDoctorPass!'});
  assert.equal(doctor.status,201);
  assert.equal(app.clinic.get('SELECT password_hash FROM users WHERE id=?',doctor.data.id).password_hash,null);
  assert.equal((await login(base,'profile_doc','IgnoredDoctorPass!')).status,401);
  assert.equal((await req(base,owner,'users',{username:'no_nurse',name:'Nurse',role:'nurse',password:pw})).status,400);
  assert.equal((await req(base,owner,'users/reset-password',{id:doctor.data.id,reason:'test'})).status,403);
  // Even an old doctor credential or session must not grant login or API access.
  app.clinic.run('UPDATE users SET password_hash=(SELECT password_hash FROM users WHERE username=?) WHERE id=?','admin',doctor.data.id);
  assert.equal((await login(base,'profile_doc',pw)).status,401);
  app.clinic.run('INSERT INTO sessions VALUES(?,?,?,?)','a'.repeat(64),doctor.data.id,'b'.repeat(48),'2026-12-22T00:00:00Z');
  assert.equal((await req(base,{headers:{cookie:'shifo_session='+'a'.repeat(64)}},'state')).status,403);
  const cash=await req(base,owner,'users',{username:'cash1',name:'Cashier',role:'cashier',password:cashierPw});
  assert.equal(cash.status,201);
  const cashier=await login(base,'cash1',cashierPw);
  assert.equal(cashier.status,200);
  const service=await req(base,owner,'services',{name:'Test consultation',price:150000,kind:'consultation',department_code:'lor'});
  assert.equal(service.status,201);
  const bed=await req(base,owner,'beds',{ward:'Test Ward',name:'101-A',daily_rate:200000});
  assert.equal(bed.status,201);
  const shift=await req(base,cashier,'shifts/open',{opening_amount:0});
  assert.equal(shift.status,201);
  const p=await req(base,cashier,'patients',{name:'Test Patient',phone:'123',sex:'male'});
  assert.equal(p.status,201);
  const id=p.data.id;
  const visit=await req(base,cashier,'crm/visits',{patient_id:id,doctor_id:doctor.data.id,visit_at:'2026-12-21T12:00',items:[{service_id:service.data.id,quantity:1}],payment:{amount:150000,method:'cash'},request_id:'counter-test-visit',next_visit_date:'2026-12-28'});
  assert.equal(visit.status,201,JSON.stringify(visit));
  assert.equal(visit.data.total,150000);
  assert.equal(app.clinic.account(id).debt,0);
  const receipt=await req(base,cashier,'receipts/'+visit.data.payment.id);
  assert.equal(receipt.status,200);
  const printable=await fetch(base+'/api/receipts/'+visit.data.payment.id+'/print?paper=A4',{headers:cashier.headers});
  assert.equal(printable.status,200);
  assert.match(await printable.text(),/A4/);
  // Direct HTTP attempts cannot bypass UI restrictions.
  const blocked=[
    ['patients/update',{id,name:'Changed',sex:'male'}],
    ['appointments/reschedule',{id:visit.data.appointment_id,start_at:'2026-12-21T14:00'}],
    ['appointments/status',{id:visit.data.appointment_id,status:'cancelled'}],
    ['appointments/status',{id:visit.data.appointment_id,status:'completed'}],
    ['crm/visits/void',{id:visit.data.id,reason:'bad'}],
    ['crm/followups',{id:visit.data.followup.id,status:'dismissed',note:'bad'}],
    ['beds/update',{id:bed.data.id,name:'Changed',ward:'Test',daily_rate:1}],
    ['reservations/cancel',{id:1}],['admissions/transfer',{admission_id:1}],
    ['admissions/discharge',{admission_id:1}],['charges',{patient_id:id,title:'arbitrary',amount:1}],
    ['charges/void',{id:1,reason:'bad'}],['services',{id:service.data.id,name:'Test',price:1}],
    ['users/status',{id:1,active:false}],['settings',{clinic_name:'Changed'}],
    ['payments',{patient_id:id,amount:1,kind:'refund',method:'cash',request_id:'bad'}],
    ['payments',{patient_id:id,amount:1,kind:'deposit',method:'cash',request_id:'bad2',approval_id:1}],
    ['orders/status',{id:1,status:'cancelled'}],['results',{order_id:1,summary:'bad'}],
    ['expenses',{title:'bad',amount:1}],['approvals/review',{id:1,decision:'approved'}],['backup',{}]
  ];
  for(const [path,data] of blocked) assert.equal((await req(base,cashier,path,data)).status,403,path);
  assert.equal(app.clinic.getPatient(id).name,'Test Patient');
  assert.equal(app.clinic.get('SELECT price FROM services WHERE id=?',service.data.id).price,150000);
  assert.equal(app.clinic.get('SELECT COUNT(*) n FROM payments').n,1);
  assert.equal((await req(base,owner,'patients/update',{id,name:'Corrected Patient',sex:'male',phone:'123'})).status,201);
  assert.equal((await req(base,owner,'appointments/status',{id:visit.data.appointment_id,status:'completed'})).status,201);
  assert.equal(app.clinic.get('SELECT status FROM crm_visits WHERE id=?',visit.data.id).status,'completed');
  const dep=await req(base,cashier,'payments',{patient_id:id,amount:50000,kind:'deposit',method:'cash',request_id:'dep'});
  assert.equal(dep.status,201);
  const refund=await req(base,cashier,'approvals',{type:'refund',payload:{patient_id:id,amount:10000,method:'cash'},reason:'Test refund',request_id:'request-refund'});
  assert.equal(refund.status,201,JSON.stringify(refund));
  assert.equal((await req(base,cashier,'approvals/execute',{id:refund.data.id})).status,403);
  assert.equal((await req(base,owner,'approvals/review',{id:refund.data.id,decision:'approved'})).status,201);
  assert.equal((await req(base,cashier,'approvals/execute',{id:refund.data.id})).status,201);
  assert.equal(app.clinic.account(id).credit,40000);
  const r=await req(base,cashier,'reservations',{patient_id:id,bed_id:bed.data.id,start_date:'2026-12-21',end_date:'2026-12-23'});
  assert.equal(r.status,201);
  assert.equal((await req(base,owner,'reservations/cancel',{id:r.data.id})).status,201);
  assert.equal((await req(base,owner,'backup',{})).status,201);
  assert.throws(()=>app.clinic.run('DELETE FROM payments WHERE id=?',visit.data.payment.id),/immutable_record/);
  // Verify production database cannot be accidentally opened by the full edition.
  await assert.rejects(createApp({production:true,file,ownerPassword:pw}),/another edition/);
});
