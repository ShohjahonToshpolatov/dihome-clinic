import test from 'node:test';
import assert from 'node:assert/strict';
import { Clinic } from '../src/clinic.mjs';

const admin={id:1,role:'admin',name:'Administrator'};
const reception={id:2,role:'reception',name:'Reception'};
const doctor={id:3,role:'doctor',name:'LOR'};
const cashier={id:6,role:'cashier',name:'Cashier'};
function setup(t) {const c=new Clinic({file:':memory:',seed:false,now:()=>new Date('2026-12-22T07:00:00Z')});t.after(()=>c.close());return c;}
const patient=c=>c.createPatient({name:'DEMO DiHome Patient',sex:'female',phone:'+998900000000'},admin);
function service(c,kind='laboratory') {return c.get('SELECT * FROM services WHERE kind=? LIMIT 1',kind);}
function need(c,method) {assert.equal(typeof c[method],'function',method+' must support the clinic workflow');}

test('DiHome profile has user-confirmed cardiologist and preserves custom settings',t=>{
  const c=setup(t);
  assert.equal(c.get("SELECT value FROM settings WHERE key='clinic_name'").value,'DiHome Medical Hospital');
  const cardiologist=c.get("SELECT * FROM users WHERE username='cardiolog'");
  assert.equal(cardiologist.name,'Mukaddas Arzikulov');
  assert.equal(cardiologist.department_code,'cardiology');
  assert.equal(cardiologist.source_status,'user_confirmed');
  assert.ok(c.all('SELECT * FROM departments').length>=10);
  assert.ok(c.get("SELECT code FROM departments WHERE code='gastroenterology'"));
  c.run("UPDATE settings SET value='Custom DiHome' WHERE key='clinic_name'");
  c.applyProfile();
  assert.equal(c.get("SELECT value FROM settings WHERE key='clinic_name'").value,'Custom DiHome');
});
test('doctor schedule rejects appointments outside working hours',t=>{
  const c=setup(t),p=patient(c);
  assert.throws(()=>c.createAppointment({patient_id:p.id,doctor_id:3,start_at:'2026-12-22T23:00',duration_minutes:30},reception),/outside_schedule/);
});
test('clinical order posts exactly one service charge when retried',t=>{
  const c=setup(t);need(c,'createOrder');const p=patient(c),s=service(c);
  const input={patient_id:p.id,service_id:s.id,request_id:'order-one',notes:'DEMO'};
  const a=c.createOrder(input,admin),b=c.createOrder(input,admin);
  assert.equal(a.id,b.id);assert.equal(c.account(p.id).charges,s.price);
  assert.match(a.number,/^DH-LAB-/);
});
test('laboratory workflow records sample and result without giving reception clinical content',t=>{
  const c=setup(t);need(c,'createOrder');need(c,'saveResult');
  const p=patient(c),s=service(c),lab=c.get("SELECT * FROM users WHERE username='laboratory'");
  const order=c.createOrder({patient_id:p.id,service_id:s.id,request_id:'lab-test'},admin);
  assert.throws(()=>c.saveResult({order_id:order.id,summary:'DEMO result'},reception),/forbidden/);
  c.orderStatus({id:order.id,status:'sampled'},lab);
  c.saveResult({order_id:order.id,summary:'DEMO result only',measurements:[{name:'Demo indicator',value:'1',unit:'test',reference:'sample'}]},lab);
  assert.equal(c.orderDetail(order.id,lab).status,'completed');
  assert.equal(c.orderDetail(order.id,lab).result.summary,'DEMO result only');
  assert.equal(c.orderDetail(order.id,reception).result,undefined);
});
test('result amendments retain prior versions and require a reason',t=>{
  const c=setup(t);need(c,'createOrder');need(c,'saveResult');
  const p=patient(c),s=service(c),lab=c.get("SELECT * FROM users WHERE username='laboratory'");
  const o=c.createOrder({patient_id:p.id,service_id:s.id,request_id:'result-version'},admin);
  c.saveResult({order_id:o.id,summary:'First'},lab);
  assert.throws(()=>c.saveResult({order_id:o.id,summary:'Second'},lab),/amendment_reason_required/);
  c.saveResult({order_id:o.id,summary:'Second',amendment_reason:'Corrected demo entry'},lab);
  assert.equal(c.orderDetail(o.id,lab).versions.length,2);
});
test('diagnostics staff cannot publish laboratory results',t=>{
  const c=setup(t);need(c,'createOrder');need(c,'saveResult');const p=patient(c),s=service(c),uzi=c.get("SELECT * FROM users WHERE username='diagnostics'");
  const o=c.createOrder({patient_id:p.id,service_id:s.id,request_id:'role-lab'},admin);
  assert.throws(()=>c.saveResult({order_id:o.id,summary:'Not permitted'},uzi),/forbidden/);
});
test('receipts have stable numbers and immutable clinic, patient and service snapshots',t=>{
  const c=setup(t);need(c,'receipt');const p=patient(c);
  c.addCharge({patient_id:p.id,title:'Consultation',amount:250000},admin);
  const pay=c.payment({patient_id:p.id,amount:300000,method:'cash',request_id:'receipt-pay'},admin);
  const receipt=c.receipt(pay.id,admin);
  assert.match(receipt.number,/^DH-2026-/);assert.equal(receipt.payment.amount,300000);assert.equal(receipt.account.credit,50000);
  c.run("UPDATE settings SET value='Changed later' WHERE key='clinic_name'");
  c.addCharge({patient_id:p.id,title:'Later service',amount:100000},admin);
  const copy=c.receipt(pay.id,admin);
  assert.equal(copy.clinic.clinic_name,'DiHome Medical Hospital');assert.equal(copy.account.charges,250000);
  assert.deepEqual(receipt,copy);
  assert.throws(()=>c.receipt(pay.id,reception),/forbidden/);
});
test('cashier cash payments require an open shift',t=>{
  const c=setup(t),p=patient(c);
  assert.throws(()=>c.payment({patient_id:p.id,amount:100000,method:'cash',request_id:'no-shift'},cashier),/cash_shift_required/);
});
test('cash shift closing accounts for cash receipts refunds and cash expenses only',t=>{
  const c=setup(t);need(c,'openShift');need(c,'closeShift');const p=patient(c);
  const shift=c.openShift({opening_amount:50000},cashier);
  c.payment({patient_id:p.id,amount:300000,method:'cash',request_id:'shift-cash'},cashier);
  c.payment({patient_id:p.id,amount:100000,method:'card',request_id:'shift-card'},cashier);
  const refund=c.requestApproval({type:'refund',payload:{patient_id:p.id,amount:20000,method:'cash'},reason:'Demo',request_id:'shift-refund'},cashier);c.reviewApproval({id:refund.id,decision:'approved'},admin);c.executeApproval(refund.id,cashier);
  const expense=c.requestApproval({type:'expense',payload:{title:'Demo cash expense',category:'other_expense',amount:10000,method:'cash',date:'2026-12-22'},reason:'Demo',request_id:'shift-expense'},cashier);c.reviewApproval({id:expense.id,decision:'approved'},admin);c.executeApproval(expense.id,cashier);
  assert.equal(c.shiftDetail(shift.id,cashier).expected_amount,320000);
  const closed=c.closeShift({id:shift.id,counted_amount:320000},cashier);
  assert.equal(closed.difference,0);assert.equal(closed.status,'closed');
  assert.throws(()=>c.closeShift({id:shift.id,counted_amount:320000},cashier),/shift_closed/);
});
test('different cashier cannot close another cashiers shift',t=>{
  const c=setup(t);need(c,'openShift');need(c,'closeShift');const s=c.openShift({opening_amount:0},cashier);
  assert.throws(()=>c.closeShift({id:s.id,counted_amount:0},{id:20,role:'cashier',name:'Other'}),/forbidden/);
});
test('prescriptions belong to a doctor visit and preserve entered text',t=>{
  const c=setup(t);need(c,'prescribe');const p=patient(c);
  const a=c.createAppointment({patient_id:p.id,doctor_id:3,start_at:'2026-12-22T09:00',duration_minutes:30},admin);
  const rx=c.prescribe({appointment_id:a.id,medicines:[{name:'DEMO medicine',dose:'DEMO dose',frequency:'Demo only',duration:'Demo only'}],instructions:'Not a real prescription'},doctor);
  assert.equal(rx.patient_id,p.id);assert.equal(rx.medicines[0].name,'DEMO medicine');
  assert.throws(()=>c.prescribe({appointment_id:a.id,medicines:[{name:'Demo'}]},reception),/forbidden/);
});
test('nurse vital signs remain associated with patient and author',t=>{
  const c=setup(t);need(c,'recordVitals');const p=patient(c),nurse=c.get("SELECT * FROM users WHERE username='nurse'");
  const v=c.recordVitals({patient_id:p.id,systolic:120,diastolic:80,pulse:72,temperature:36.6,spo2:98},nurse);
  assert.equal(v.patient_id,p.id);assert.equal(v.actor_id,nurse.id);assert.equal(v.temperature,36.6);
  assert.throws(()=>c.recordVitals({patient_id:p.id,pulse:-1},nurse),/invalid_vitals/);
});
test('cancelling charged waiting visit requires manager reason and releases the charge',t=>{
  const c=setup(t),p=patient(c),s=c.get("SELECT * FROM services WHERE department_code='lor' AND kind='consultation' LIMIT 1");
  c.run('UPDATE services SET price=150000 WHERE id=?',s.id);
  const a=c.createAppointment({patient_id:p.id,doctor_id:3,start_at:'2026-12-22T10:00',duration_minutes:30,service_id:s.id},admin);
  c.payment({patient_id:p.id,amount:150000,method:'cash',request_id:'cancel-visit-pay'},admin);
  assert.throws(()=>c.appointmentStatus(a.id,'cancelled',reception,'Requested'),/charged_visit_cancel/);
  c.appointmentStatus(a.id,'cancelled',admin,'Patient rescheduled elsewhere');
  assert.equal(c.account(p.id).charges,0);assert.equal(c.account(p.id).credit,150000);
});
test('rescheduling detects a new collision without losing original appointment',t=>{
  const c=setup(t);need(c,'rescheduleAppointment');const p=patient(c);
  const a=c.createAppointment({patient_id:p.id,doctor_id:3,start_at:'2026-12-22T09:00',duration_minutes:30},admin);
  c.createAppointment({patient_id:p.id,doctor_id:3,start_at:'2026-12-22T10:00',duration_minutes:30},admin);
  assert.throws(()=>c.rescheduleAppointment({id:a.id,start_at:'2026-12-22T10:00',duration_minutes:30},reception),/doctor_busy/);
  assert.equal(c.get('SELECT start_at FROM appointments WHERE id=?',a.id).start_at,'2026-12-22T04:00:00.000Z');
});
test('editing clinical note preserves previous versions',t=>{
  const c=setup(t),p=patient(c),a=c.createAppointment({patient_id:p.id,doctor_id:3,start_at:'2026-12-22T09:00',duration_minutes:30},admin);
  c.saveNote({appointment_id:a.id,complaint:'First note'},doctor);c.saveNote({appointment_id:a.id,complaint:'Second note'},doctor);
  const versions=c.all('SELECT * FROM note_versions');assert.equal(versions.length,2);assert.equal(JSON.parse(versions[0].snapshot).complaint,'First note');
});
test('new demo database can be initialized on a Sunday',t=>{
  let c;assert.doesNotThrow(()=>{c=new Clinic({file:':memory:',seed:true,now:()=>new Date('2026-12-27T07:00:00Z')});});t.after(()=>c?.close());
});

test('voided charges leave current billed reports and cancelled visits cannot reopen',t=>{
 const c=setup(t),p=patient(c),s=c.get("SELECT * FROM services WHERE department_code='cardiology' AND kind='consultation' LIMIT 1"),d=c.get("SELECT * FROM users WHERE username='cardiolog'");
 const a=c.createAppointment({patient_id:p.id,doctor_id:d.id,service_id:s.id,start_at:'2026-12-22T10:00',duration_minutes:30},admin);
 assert.equal(c.report('2026-12-22','2026-12-22').billed,s.price);
 c.appointmentStatus(a.id,'cancelled',admin,'Demo cancellation');
 assert.equal(c.report('2026-12-22','2026-12-22').billed,0);
 assert.throws(()=>c.appointmentStatus(a.id,'waiting',admin),/visit_finalized/);
 assert.throws(()=>c.saveNote({appointment_id:a.id,complaint:'Invalid cancelled visit'},d),/visit_finalized/);
});
