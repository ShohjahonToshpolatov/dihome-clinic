import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/server.mjs';

test('DiHome HTTP workflows',async t=>{
  const app=await createApp({file:':memory:',seed:true,now:()=>new Date('2026-12-22T07:00:00Z')});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  t.after(async()=>{await new Promise(resolve=>app.server.close(resolve));app.clinic.close();});
  const base='http://127.0.0.1:'+app.server.address().port;
  async function auth(username){const r=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:'Demo2026!'})});const data=await r.json();return {cookie:r.headers.get('set-cookie')?.split(';')[0],'x-csrf-token':data.csrf,'content-type':'application/json'};}
  const admin=await auth('admin'),rec=await auth('reception'),lab=await auth('laboratory'),cash=await auth('cashier'),doc=await auth('doctor');
  const post=(path,data,headers=admin)=>fetch(base+'/api/'+path,{method:'POST',headers,body:JSON.stringify(data)});
  const get=(path,headers=admin)=>fetch(base+'/api/'+path,{headers});

  await t.test('state publishes DiHome departments and role-scoped worklists',async()=>{
    const state=await (await get('state')).json();
    assert.equal(state.settings.clinic_name,'DiHome Medical Hospital');assert.ok(state.departments?.length>=10);
    assert.equal(state.doctors.find(d=>d.name==='Mukaddas Arzikulov').department_code,'cardiology');
    const operator=state.operators.find(u=>u.role==='laboratory');assert.equal(operator.source_status,'catalogue');assert.equal(operator.work_start,'08:00');
    const limited=await(await get('state',lab)).json();assert.ok(Array.isArray(limited.orders));assert.equal(limited.report,undefined);assert.equal(limited.users,undefined);
  });
  let order;
  await t.test('reception orders test and lab publishes result through API',async()=>{
    const s=app.clinic.get("SELECT id FROM services WHERE kind='laboratory' LIMIT 1");
    const r=await post('orders',{patient_id:1,service_id:s.id,request_id:'api-lab-order'},rec);assert.equal(r.status,201);order=await r.json();
    assert.equal((await post('results',{order_id:order.id,summary:'DEMO result only'},rec)).status,403);
    assert.equal((await post('orders/status',{id:order.id,status:'sampled'},lab)).status,201);
    assert.equal((await post('results',{order_id:order.id,summary:'DEMO result only',measurements:[{name:'Demo',value:'1',unit:'test',reference:'Demo'}]},lab)).status,201);
    const detail=await(await get('orders/'+order.id,lab)).json();assert.equal(detail.result.summary,'DEMO result only');
    const front=await(await get('orders/'+order.id,rec)).json();assert.equal(front.result,undefined);
  });
  await t.test('cashier can open shift, collect payment and retrieve immutable receipt',async()=>{
    assert.equal((await post('shifts/open',{opening_amount:100000},cash)).status,201);
    const paid=await post('payments',{patient_id:1,amount:150000,method:'cash',request_id:'api-dihome-pay'},cash);assert.equal(paid.status,201);
    const p=await paid.json();
    const r=await get('receipts/'+p.id,cash);assert.equal(r.status,200);const receipt=await r.json();assert.equal(receipt.payment.amount,150000);
    const page=await get('receipts/'+p.id+'/print?lang=ru&paper=80',cash);assert.equal(page.status,200);assert.match(page.headers.get('content-type'),/text\/html/);assert.match(await page.text(),/DiHome/);
    assert.equal((await get('receipts/'+p.id,rec)).status,200); // legacy reception login now uses the combined role
  });
  await t.test('doctor prescriptions and nurse observations appear in clinical patient card',async()=>{
    const rx=await post('prescriptions',{appointment_id:1,medicines:[{name:'DEMO medicine',dose:'Demo',frequency:'Demo',duration:'Demo'}],instructions:'Not medical advice'},doc);assert.equal(rx.status,201);
    const nurse=await auth('nurse');const v=await post('vitals',{patient_id:1,pulse:70,temperature:36.6},nurse);assert.equal(v.status,201);
    const patient=await(await get('patients/1',doc)).json();assert.ok(patient.prescriptions.length);assert.ok(patient.vitals.length);
    const privateCard=await(await get('patients/1',rec)).json();assert.equal(privateCard.prescriptions,undefined);assert.equal(privateCard.vitals,undefined);
  });
  await t.test('branded assets are served locally',async()=>{
    const r=await fetch(base+'/logo.svg');assert.equal(r.status,200);assert.match(await r.text(),/DiHome/);
    const main=await fetch(base+'/');assert.match(await main.text(),/DiHome/);
  });
  await t.test('administrator can confirm service tariff and edit clinician schedule',async()=>{
    const cardio=app.clinic.get("SELECT * FROM users WHERE username='cardiolog'");
    const updated=await post('users/profile',{id:cardio.id,name:'Mukaddas Arzikulov',department_code:'cardiology',specialty:'Kardiolog',work_start:'09:00',work_end:'18:00',work_days:'1,2,3,4,5,6'});assert.equal(updated.status,200);
    const s=app.clinic.get("SELECT * FROM services WHERE department_code='cardiology' LIMIT 1");
    assert.equal((await post('services',{id:s.id,name:s.name,price:250000,kind:s.kind,department_code:s.department_code})).status,201);
    assert.equal(app.clinic.get('SELECT source_status FROM services WHERE id=?',s.id).source_status,'manual');
    assert.equal((await post('users/status',{id:1,active:false})).status,400);
  });
});
