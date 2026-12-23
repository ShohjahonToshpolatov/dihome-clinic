import test from 'node:test';
import assert from 'node:assert/strict';

const serverModule = await import('../src/server.mjs').catch(() => ({}));
async function setup(t) {
  assert.equal(typeof serverModule.createApp, 'function', 'HTTP application must expose the clinic workflows');
  const app = await serverModule.createApp({ file: ':memory:', seed: true, now: () => new Date('2026-12-21T07:00:00Z') });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  t.after(async () => { await new Promise(resolve => app.server.close(resolve)); app.clinic.close(); });
  const base = 'http://127.0.0.1:' + app.server.address().port;
  return { ...app, base };
}
async function login(base, username = 'admin', password = 'Demo2026!') {
  const response = await fetch(base + '/api/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
  const data = await response.json();
  return { response, data, cookie: response.headers.get('set-cookie')?.split(';')[0], csrf: data.csrf };
}
const headers = auth => ({ cookie: auth.cookie, 'x-csrf-token': auth.csrf, 'content-type': 'application/json' });

test('unauthenticated callers cannot read patient state', async t => {
  const { base } = await setup(t);
  assert.equal((await fetch(base + '/api/state')).status, 401);
});
test('login uses HttpOnly cookies and session survives state reload', async t => {
  const { base } = await setup(t), auth = await login(base);
  assert.equal(auth.response.status, 200);
  assert.match(auth.response.headers.get('set-cookie'), /HttpOnly/);
  assert.match(auth.response.headers.get('set-cookie'), /SameSite=Strict/);
  const state = await (await fetch(base + '/api/state', { headers: { cookie: auth.cookie } })).json();
  assert.equal(state.user.role, 'admin');
  assert.equal(state.patients.length, 6);
  assert.equal(state.users.some(u => 'password_hash' in u), false);
});
test('incorrect login does not create a session', async t => {
  const { base } = await setup(t), auth = await login(base, 'admin', 'wrong');
  assert.equal(auth.response.status, 401);
  assert.equal(auth.cookie, undefined);
});
test('mutation requires valid CSRF token and rejects cross-origin requests', async t => {
  const { base } = await setup(t), auth = await login(base);
  const body = JSON.stringify({ name: 'API Demo', phone: '', sex: 'male' });
  const missing = await fetch(base + '/api/patients', { method: 'POST', headers: { cookie: auth.cookie, 'content-type': 'application/json' }, body });
  assert.equal(missing.status, 403);
  const cross = await fetch(base + '/api/patients', { method: 'POST', headers: { ...headers(auth), origin: 'https://unrelated.example' }, body });
  assert.equal(cross.status, 403);
});
test('merged reception login registers and collects payments without clinical note access', async t => {
  const { base } = await setup(t), auth = await login(base, 'reception');
  const response = await fetch(base + '/api/patients', { method: 'POST', headers: headers(auth), body: JSON.stringify({ name: 'API Demo', sex: 'female' }) });
  assert.equal(response.status, 201);
  const p = await response.json();
  const payment = await fetch(base + '/api/payments', { method: 'POST', headers: headers(auth), body: JSON.stringify({ patient_id: p.id, amount: 100000, method: 'cash', request_id: 'bad-role' }) });
  assert.equal(payment.status, 409);
  assert.equal((await payment.json()).error, 'cash_shift_required');
  assert.equal(auth.data.user.role,'cashier');
  const shift=await fetch(base+'/api/shifts/open',{method:'POST',headers:headers(auth),body:JSON.stringify({opening_amount:0})});
  assert.equal(shift.status,201);
  const paid=await fetch(base+'/api/payments',{method:'POST',headers:headers(auth),body:JSON.stringify({patient_id:p.id,amount:100000,kind:'deposit',method:'cash',request_id:'merged-counter-pay'})});
  assert.equal(paid.status,201);
  const detail = await (await fetch(base + '/api/patients/1', { headers: headers(auth) })).json();
  assert.equal(detail.notes, undefined);
});
test('doctor sees own schedule and saves a real clinical note', async t => {
  const { base } = await setup(t), auth = await login(base, 'doctor');
  const state = await (await fetch(base + '/api/state', { headers: headers(auth) })).json();
  assert.ok(state.appointments.length > 0);
  assert.ok(state.appointments.every(a => a.doctor_id === 3));
  const saved = await fetch(base + '/api/notes', { method: 'POST', headers: headers(auth), body: JSON.stringify({ appointment_id: 1, complaint: 'API DEMO note', diagnosis: 'Test', treatment: 'Demo only', diet: 'soft' }) });
  assert.equal(saved.status, 201);
  const detail = await (await fetch(base + '/api/patients/1', { headers: headers(auth) })).json();
  assert.equal(detail.notes[0].complaint, 'API DEMO note');
});
test('kitchen receives diet totals without patient names or financial report', async t => {
  const { base } = await setup(t), auth = await login(base, 'kitchen');
  const state = await (await fetch(base + '/api/state', { headers: headers(auth) })).json();
  assert.equal(state.patients, undefined);
  assert.equal(state.report, undefined);
  assert.ok(state.diets.length > 0);
  assert.ok(state.stock.every(s => s.category === 'food'));
  assert.equal((await fetch(base + '/api/reports', { headers: headers(auth) })).status, 403);
});
test('CSV export neutralizes spreadsheet formulas from patient entered text', async t => {
  const { base, clinic } = await setup(t), auth = await login(base);
  clinic.createPatient({ name: '=HYPERLINK("https://example.test")', sex: 'male' }, { id: 1, role: 'admin', name: 'Demo' });
  const csv = await (await fetch(base + '/api/export?type=patients', { headers: headers(auth) })).text();
  assert.match(csv, /'=HYPERLINK/);
});
test('logout invalidates the existing server session', async t => {
  const { base } = await setup(t), auth = await login(base);
  assert.equal((await fetch(base + '/api/logout', { method: 'POST', headers: headers(auth), body: '{}' })).status, 200);
  assert.equal((await fetch(base + '/api/state', { headers: headers(auth) })).status, 401);
});
test('invalid JSON returns a clear client error', async t => {
  const { base } = await setup(t), auth = await login(base);
  const response = await fetch(base + '/api/patients', { method: 'POST', headers: headers(auth), body: '{broken' });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'invalid_json');
});
test('two concurrent reservation requests cannot claim the same bed', async t => {
  const { base } = await setup(t), auth = await login(base);
  const body = JSON.stringify({ patient_id: 3, bed_id: 2, start_date:'2026-12-22', end_date:'2026-12-24' });
  const results = await Promise.all([1,2].map(()=>fetch(base+'/api/reservations',{method:'POST',headers:headers(auth),body})));
  assert.deepEqual(results.map(r=>r.status).sort(),[201,409]);
});
test('administrator creates a new doctor account that can sign in', async t => {
  const { base } = await setup(t), auth = await login(base);
  const response = await fetch(base+'/api/users',{method:'POST',headers:headers(auth),body:JSON.stringify({username:'demo_lor',name:'Demo LOR',role:'doctor',specialty:'LOR',password:'Example2026!'})});
  assert.equal(response.status,201);
  const created = await login(base,'demo_lor','Example2026!');
  assert.equal(created.response.status,200);
  assert.equal(created.data.user.role,'doctor');
});
test('patient and bed editing endpoints enforce their roles', async t => {
  const { base } = await setup(t), auth = await login(base), rec = await login(base,'reception');
  const patientResponse = await fetch(base+'/api/patients/update',{method:'POST',headers:headers(rec),body:JSON.stringify({id:1,name:'DEMO Updated',sex:'male',phone:'+998900000001'})});
  assert.equal(patientResponse.status,201);
  const bedResponse = await fetch(base+'/api/beds/update',{method:'POST',headers:headers(rec),body:JSON.stringify({id:2,name:'101-B',ward:'Standart',daily_rate:100000})});
  assert.equal(bedResponse.status,403);
  const allowed = await fetch(base+'/api/beds/update',{method:'POST',headers:headers(auth),body:JSON.stringify({id:2,name:'101-B',ward:'Standart',daily_rate:100000})});
  assert.equal(allowed.status,201);
});

test('JSON scalar and array request bodies produce 400, not a server error', async t => {
  const { base } = await setup(t), auth = await login(base);
  for (const body of ['null', '[]', 'true', '"text"']) {
    const r = await fetch(base+'/api/patients', { method:'POST', headers:headers(auth), body });
    assert.equal(r.status,400);
    assert.equal((await r.json()).error,'invalid_json');
  }
});

test('production starts clean, rejects demo login, preserves data on restart and blocks demo seeding', async t => {
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(),'dihome-live-')), file = join(dir,'clinic-live.sqlite');
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  await assert.rejects(serverModule.createApp({file,production:true,ownerPassword:'Demo2026!'}),/CLINIC_OWNER_PASSWORD/);
  const app = await serverModule.createApp({file,production:true,ownerPassword:'UniqueTestOwner!2026'});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const base = 'http://127.0.0.1:'+app.server.address().port;
  try {
    assert.equal((await (await fetch(base+'/api/health')).json()).demo,false);
    assert.equal((await login(base)).response.status,401);
    assert.equal((await login(base,'cashier','UniqueTestOwner!2026')).response.status,401);
    const auth = await login(base,'admin','UniqueTestOwner!2026');
    assert.equal(auth.response.status,200);
    const state = await (await fetch(base+'/api/state',{headers:headers(auth)})).json();
    assert.equal(state.patients.length,0);
    assert.equal(state.beds.length,0);
    assert.equal(state.services.length,0);
    assert.equal(state.users.length,1);
    assert.equal(state.users.filter(u=>u.active).length,1);
    assert.equal(state.payments.length,0);
    assert.equal(state.expenses.length,0);
    assert.equal(state.stock.length,0);
    assert.equal(state.appointments.length,0);
    assert.ok(state.audit.every(row=>row.action==='auth.login'));
    const userResponse = await fetch(base+'/api/users',{method:'POST',headers:headers(auth),body:JSON.stringify({username:'new_cashier',name:'Test Cashier',role:'cashier',password:'NewCashierTest2026!'})});
    assert.equal(userResponse.status,201);
    const cashier = await login(base,'new_cashier','NewCashierTest2026!');
    assert.equal(cashier.response.status,200);
    const bedResponse = await fetch(base+'/api/beds',{method:'POST',headers:headers(auth),body:JSON.stringify({ward:'Test ward',name:'1-A',daily_rate:180000})});
    assert.equal(bedResponse.status,201);
    const response = await fetch(base+'/api/patients',{method:'POST',headers:headers(auth),body:JSON.stringify({name:'Test only',sex:'male'})});
    assert.equal(response.status,201);
  } finally { await new Promise(resolve=>app.server.close(resolve)); app.clinic.close(); }
  const restart = await serverModule.createApp({file,production:true,ownerPassword:''});
  assert.equal(restart.clinic.get('SELECT COUNT(*) n FROM patients').n,1);
  assert.equal(restart.clinic.get('SELECT COUNT(*) n FROM users').n,2);
  assert.equal(restart.clinic.get("SELECT username FROM users WHERE id=2").username,'new_cashier');
  assert.equal(restart.clinic.get('SELECT daily_rate FROM beds WHERE id=1').daily_rate,180000);
  restart.clinic.close();
  await assert.rejects(serverModule.createApp({file}),/Refusing to seed/);
});
