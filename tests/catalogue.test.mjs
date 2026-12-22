import test from 'node:test';
import assert from 'node:assert/strict';
import {Clinic} from '../src/clinic.mjs';
import {createApp} from '../src/server.mjs';
const pending=['endocrinology','traumatology','proctology','urology','neurology','gynecology','pediatrics'];
const setup=t=>{const c=new Clinic({seed:false});t.after(()=>c.close());return c;};
test('banner departments are present and pending consultations cannot be booked as free services',t=>{
 const c=setup(t);
 for(const code of pending){assert.ok(c.get('SELECT code FROM departments WHERE code=?',code),code);const s=c.get("SELECT * FROM services WHERE department_code=? AND kind='consultation'",code);assert.ok(s,'consultation for '+code);assert.equal(s.active,0);assert.equal(s.source_status,'unconfirmed');assert.ok(!c.doctorCatalog(3).some(x=>x.id===s.id));}
});
test('catalogue migration is repeatable and preserves confirmed prices contacts and real staff',t=>{
 const c=setup(t),s=c.get("SELECT * FROM services WHERE department_code='urology'"),count=c.get('SELECT COUNT(*) n FROM services').n;
 assert.ok(s);c.run("UPDATE services SET price=175000,active=1,source_status='manual' WHERE id=?",s.id);
 c.run("UPDATE settings SET value='Clinic confirmed phone' WHERE key='phone'");const users=c.get('SELECT COUNT(*) n FROM users').n;c.applyProfile();c.applyProfile();
 assert.equal(c.get('SELECT price FROM services WHERE id=?',s.id).price,175000);assert.equal(c.get('SELECT COUNT(*) n FROM services').n,count);assert.equal(c.get('SELECT COUNT(*) n FROM users').n,users);assert.equal(c.get("SELECT value FROM settings WHERE key='phone'").value,'Clinic confirmed phone');
});
test('only owner sees draft services and can activate them with a confirmed positive price',async t=>{
 const app=await createApp({file:':memory:',helpOptions:{geminiKey:'',deepseekKey:''}});await new Promise(r=>app.server.listen(0,'127.0.0.1',r));t.after(async()=>{await new Promise(r=>app.server.close(r));app.clinic.close();});const base='http://127.0.0.1:'+app.server.address().port;
 async function login(username){const r=await fetch(base+'/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({username,password:'Demo2026!'})}),v=await r.json();return {cookie:r.headers.get('set-cookie').split(';')[0],'x-csrf-token':v.csrf,'content-type':'application/json'};}
 const owner=await login('admin'),cashier=await login('cashier');const state=async h=>(await fetch(base+'/api/state',{headers:h})).json();const os=await state(owner),cs=await state(cashier);assert.equal(os.service_drafts?.length,7);assert.equal(cs.service_drafts,undefined);assert.ok(!cs.services.some(s=>pending.includes(s.department_code)));const s=os.service_drafts.find(s=>s.department_code==='urology'),payload={...s,price:0};
 const post=(p,h)=>fetch(base+'/api/services',{method:'POST',headers:h,body:JSON.stringify(p)});
 assert.equal((await post(payload,cashier)).status,403);assert.equal((await post(payload,owner)).status,400);assert.equal((await post({...payload,price:175000},owner)).status,201);
 const after=await state(cashier);assert.equal(after.services.find(x=>x.id===s.id).price,175000);assert.equal((await state(owner)).service_drafts.length,6);app.clinic.applyProfile();assert.equal(app.clinic.get('SELECT price FROM services WHERE id=?',s.id).price,175000);
});
