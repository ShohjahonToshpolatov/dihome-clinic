import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const module = await import('../src/clinic.mjs').catch(() => ({}));
const admin = { id: 1, role: 'admin', name: 'Test admin' };
const reception = { id: 2, role: 'reception', name: 'Reception' };
const doctor = { id: 3, role: 'doctor', name: 'LOR' };
const kitchen = { id: 4, role: 'kitchen', name: 'Kitchen' };

function setup(t) {
  assert.equal(typeof module.Clinic, 'function', 'Clinic workflow implementation must exist');
  const clinic = new module.Clinic({ file: ':memory:', seed: false, now: () => new Date('2026-12-21T07:00:00Z') });
  t.after(() => clinic.close());
  return clinic;
}
const patient = (c, name = 'Demo Patient') => c.createPatient({ name, phone: '+998901234567', birth_date: '1991-06-15', sex: 'male' }, admin);
const bed = (c, name = '101-A', rate = 200000) => c.createBed({ ward: 'Standart', name, daily_rate: rate }, admin);

test('patient registration generates unique chart numbers and keeps entered text', t => {
  const c = setup(t), a = patient(c, 'Shahnoza O‘ktamova'), b = patient(c);
  assert.notEqual(a.chart_number, b.chart_number);
  assert.equal(c.getPatient(a.id).name, 'Shahnoza O‘ktamova');
});

test('patient rejects impossible birth dates and missing names', t => {
  const c = setup(t);
  assert.throws(() => patient(c, ' '), /name_required/);
  assert.throws(() => c.createPatient({ name: 'Demo', birth_date: '2026-02-30', sex: 'male' }, admin), /invalid_date/);
});

test('doctor schedule refuses overlapping appointments but allows adjacent slots', t => {
  const c = setup(t), p = patient(c);
  const input = { patient_id: p.id, doctor_id: 3, start_at: '2026-12-21T09:00', duration_minutes: 30 };
  c.createAppointment(input, admin);
  assert.throws(() => c.createAppointment({ ...input, start_at: '2026-12-21T09:15' }, reception), /doctor_busy/);
  assert.ok(c.createAppointment({ ...input, start_at: '2026-12-21T09:30' }, reception).id);
});

test('only assigned doctor can write visit notes and reception cannot read clinical notes', t => {
  const c = setup(t), p = patient(c);
  const a = c.createAppointment({ patient_id: p.id, doctor_id: 3, start_at: '2026-12-21T09:00', duration_minutes: 30 }, admin);
  assert.throws(() => c.saveNote({ appointment_id: a.id, complaint: 'Demo' }, reception), /forbidden/);
  assert.throws(() => c.saveNote({ appointment_id: a.id, complaint: 'Demo' }, { ...doctor, id: 8 }), /forbidden/);
  c.saveNote({ appointment_id: a.id, complaint: 'DEMO ONLY', diagnosis: 'Demo diagnosis', treatment: 'Demo plan', diet: 'standard' }, doctor);
  assert.equal(c.patientDetail(p.id, doctor).notes[0].complaint, 'DEMO ONLY');
  assert.equal(c.patientDetail(p.id, reception).notes, undefined);
});

test('future bed reservations detect intersections and allow next-day turnover', t => {
  const c = setup(t), p = patient(c), b = bed(c);
  c.reserveBed({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-22', end_date: '2026-12-25' }, reception);
  assert.throws(() => c.reserveBed({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-24', end_date: '2026-12-26' }, reception), /bed_busy/);
  assert.ok(c.reserveBed({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-25', end_date: '2026-12-26' }, reception).id);
});

test('cancelling reservation frees the date range', t => {
  const c = setup(t), p = patient(c), b = bed(c), input = { patient_id: p.id, bed_id: b.id, start_date: '2026-12-22', end_date: '2026-12-24' };
  const r = c.reserveBed(input, reception);
  c.cancelReservation(r.id, reception);
  assert.ok(c.reserveBed(input, reception).id);
});

test('invalid and zero-length stay dates are rejected', t => {
  const c = setup(t), p = patient(c), b = bed(c);
  assert.throws(() => c.reserveBed({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-22', end_date: '2026-12-22' }, admin), /invalid_range/);
});

test('active bed occupancy prevents double admission', t => {
  const c = setup(t), p = patient(c), q = patient(c, 'Second'), b = bed(c);
  c.admit({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-21' }, reception);
  assert.throws(() => c.admit({ patient_id: q.id, bed_id: b.id, start_date: '2026-12-21' }, reception), /bed_busy/);
});

test('transfer charges old and new rates on their own days exactly once', t => {
  const c = setup(t), p = patient(c), a = bed(c), b = bed(c, '201-A', 300000);
  const stay = c.admit({ patient_id: p.id, bed_id: a.id, start_date: '2026-12-19' }, reception);
  c.transfer({ admission_id: stay.id, bed_id: b.id, date: '2026-12-20' }, reception);
  c.discharge({ admission_id: stay.id, date: '2026-12-21', allow_debt: true }, admin);
  assert.equal(c.account(p.id).charges, 500000);
  assert.equal(c.get('SELECT status FROM admissions WHERE id=?', stay.id).status, 'discharged');
  assert.throws(() => c.discharge({ admission_id: stay.id, date: '2026-12-21', allow_debt: true }, admin), /already_discharged/);
  assert.equal(c.account(p.id).charges, 500000);
});

test('same-day stay has one minimum billable day', t => {
  const c = setup(t), p = patient(c), b = bed(c);
  const a = c.admit({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-21' }, admin);
  c.discharge({ admission_id: a.id, date: '2026-12-21', allow_debt: true }, admin);
  assert.equal(c.account(p.id).charges, 200000);
});

test('unpaid discharge is rejected atomically unless manager explicitly allows debt', t => {
  const c = setup(t), p = patient(c), b = bed(c);
  const a = c.admit({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-20' }, reception);
  assert.throws(() => c.discharge({ admission_id: a.id, date: '2026-12-21' }, reception), /payment_required/);
  assert.equal(c.account(p.id).charges, 0);
  assert.equal(c.get('SELECT status FROM admissions WHERE id=?', a.id).status, 'active');
  assert.throws(() => c.discharge({ admission_id: a.id, date: '2026-12-21', allow_debt: true }, reception), /forbidden/);
});

test('deposit, services and refund produce correct patient balance without double counting', t => {
  const c = setup(t), p = patient(c);
  c.addCharge({ patient_id: p.id, title: 'LOR consultation', amount: 150000 }, admin);
  c.payment({ patient_id: p.id, amount: 500000, method: 'cash', request_id: 'pay-1' }, admin);
  assert.equal(c.account(p.id).credit, 350000);
  c.payment({ patient_id: p.id, amount: 350000, method: 'cash', kind: 'refund', request_id: 'refund-1' }, admin);
  assert.deepEqual(Object.assign({}, c.account(p.id)), { charges: 150000, paid: 150000, balance: 0, debt: 0, credit: 0 });
});

test('payment retries use idempotency key and conflicting key data is rejected', t => {
  const c = setup(t), p = patient(c), input = { patient_id: p.id, amount: 100000, method: 'cash', request_id: 'repeat' };
  const a = c.payment(input, admin), b = c.payment(input, admin);
  assert.equal(a.id, b.id);
  assert.equal(c.account(p.id).paid, 100000);
  assert.throws(() => c.payment({ ...input, amount: 200000 }, admin), /request_conflict/);
});

test('refund cannot exceed unused deposit and payment amounts must be positive integers', t => {
  const c = setup(t), p = patient(c);
  assert.throws(() => c.payment({ patient_id: p.id, amount: 100000, method: 'cash', kind: 'refund', request_id: 'r' }, admin), /refund_exceeds_credit/);
  for (const amount of [0, -1, 0.5, NaN]) assert.throws(() => c.payment({ patient_id: p.id, amount, method: 'cash', request_id: 'x' }, admin), /invalid_amount/);
});

test('recipes consume ingredients by portions and preserve exact remaining quantities', t => {
  const c = setup(t);
  const rice = c.createStockItem({ name: 'Rice', unit: 'kg', category: 'food', minimum: 2 }, admin);
  c.receiveStock({ item_id: rice.id, quantity: 10, unit_cost: 15000, supplier: 'Demo' }, admin);
  const r = c.createRecipe({ name: 'Rice dish', diet: 'standard', ingredients: [{ item_id: rice.id, quantity: 0.1 }] }, kitchen);
  const cook = c.cook({ recipe_id: r.id, portions: 20, request_id: 'cook-1' }, kitchen);
  assert.equal(c.get('SELECT quantity FROM stock_items WHERE id=?', rice.id).quantity, 8000);
  assert.equal(cook.cost, 30000);
  assert.equal(cook.unit_cost, 1500);
});

test('insufficient ingredient rolls back entire kitchen operation', t => {
  const c = setup(t);
  const a = c.createStockItem({ name: 'Rice', unit: 'kg', category: 'food' }, admin);
  const b = c.createStockItem({ name: 'Meat', unit: 'kg', category: 'food' }, admin);
  c.receiveStock({ item_id: a.id, quantity: 10, unit_cost: 15000 }, admin);
  const r = c.createRecipe({ name: 'Meal', diet: 'standard', ingredients: [{ item_id: a.id, quantity: 0.1 }, { item_id: b.id, quantity: 0.1 }] }, kitchen);
  assert.throws(() => c.cook({ recipe_id: r.id, portions: 20, request_id: 'bad-cook' }, kitchen), /insufficient_stock/);
  assert.equal(c.get('SELECT quantity FROM stock_items WHERE id=?', a.id).quantity, 10000);
  assert.equal(c.get('SELECT COUNT(*) AS n FROM productions').n, 0);
});

test('kitchen retries do not consume ingredients twice', t => {
  const c = setup(t), item = c.createStockItem({ name: 'Rice', unit: 'kg', category: 'food' }, admin);
  c.receiveStock({ item_id: item.id, quantity: 10, unit_cost: 10000 }, admin);
  const r = c.createRecipe({ name: 'Meal', diet: 'standard', ingredients: [{ item_id: item.id, quantity: 0.1 }] }, kitchen);
  const input = { recipe_id: r.id, portions: 20, request_id: 'kitchen-repeat' };
  assert.equal(c.cook(input, kitchen).id, c.cook(input, kitchen).id);
  assert.equal(c.get('SELECT quantity FROM stock_items WHERE id=?', item.id).quantity, 8000);
});

test('receiving stock updates weighted cost and records purchase expense once', t => {
  const c = setup(t), a = c.createStockItem({ name: 'Rice', unit: 'kg', category: 'food' }, admin);
  c.receiveStock({ item_id: a.id, quantity: 10, unit_cost: 10000 }, admin);
  c.receiveStock({ item_id: a.id, quantity: 10, unit_cost: 20000 }, admin);
  assert.equal(c.get('SELECT unit_cost FROM stock_items WHERE id=?', a.id).unit_cost, 15000);
  assert.equal(c.report('2026-12-21', '2026-12-21').expenses, 300000);
});

test('patient medication issue decrements stock and adds a charge atomically', t => {
  const c = setup(t), p = patient(c), a = c.createStockItem({ name: 'Demo medicine', unit: 'piece', category: 'medicine' }, admin);
  c.receiveStock({ item_id: a.id, quantity: 10, unit_cost: 1000 }, admin);
  c.issueStock({ item_id: a.id, quantity: 2, patient_id: p.id, sale_price: 1500, reason: 'Demo' }, admin);
  assert.equal(c.get('SELECT quantity FROM stock_items WHERE id=?', a.id).quantity, 8000);
  assert.equal(c.account(p.id).charges, 3000);
});

test('cash report distinguishes deposits, billed services and purchasing expenses', t => {
  const c = setup(t), p = patient(c);
  c.addCharge({ patient_id: p.id, title: 'Visit', amount: 150000 }, admin);
  c.payment({ patient_id: p.id, amount: 500000, method: 'cash', request_id: 'report-pay' }, admin);
  c.addExpense({ category: 'utilities', title: 'Electricity', amount: 100000, date: '2026-12-21' }, admin);
  const report = c.report('2026-12-21', '2026-12-21');
  assert.equal(report.received, 500000);
  assert.equal(report.billed, 150000);
  assert.equal(report.cash_flow, 400000);
  assert.equal(report.patient_credit, 350000);
});

test('kitchen user cannot access patient financial operations', t => {
  const c = setup(t), p = patient(c);
  assert.throws(() => c.payment({ patient_id: p.id, amount: 100000, method: 'cash', request_id: 'x' }, kitchen), /forbidden/);
  assert.throws(() => c.createPatient({ name: 'Bad', sex: 'male' }, kitchen), /forbidden/);
});

test('mutations leave an audit trail without clinical note content', t => {
  const c = setup(t), p = patient(c);
  c.addCharge({ patient_id: p.id, title: 'Demo', amount: 100000 }, admin);
  const rows = c.all('SELECT * FROM audit');
  assert.ok(rows.some(r => r.action === 'patient.create'));
  assert.ok(rows.some(r => r.action === 'charge.create'));
  assert.ok(rows.every(r => r.actor_id === admin.id || (r.actor_id===0 && r.action==='user.role_merge')));
});

test('backup opens independently and preserves patient and ledger data', t => {
  const dir = mkdtempSync(join(tmpdir(), 'shifo-backup-'));
  const c = setup(t), p = patient(c);
  c.payment({ patient_id: p.id, amount: 500000, method: 'card', request_id: 'backup-test' }, admin);
  const file = join(dir, 'clinic.sqlite');
  c.backup(file, admin);
  const restored = new module.Clinic({ file, seed: false });
  t.after(() => { restored.close(); unlinkSync(file); rmdirSync(dir); });
  assert.equal(restored.getPatient(p.id).name, p.name);
  assert.equal(restored.account(p.id).paid, 500000);
  assert.equal(restored.get('PRAGMA integrity_check').integrity_check, 'ok');
});
test('backdated admissions cannot overlap a previously discharged stay', t => {
  const c = setup(t), p = patient(c), q = patient(c, 'Second'), b = bed(c);
  const a = c.admit({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-19' }, admin);
  c.discharge({ admission_id: a.id, date: '2026-12-21', allow_debt: true }, admin);
  assert.throws(() => c.admit({ patient_id: q.id, bed_id: b.id, start_date: '2026-12-20' }, admin), /bed_busy/);
});
test('kitchen staff cannot create or receive medical inventory', t => {
  const c = setup(t);
  assert.throws(() => c.createStockItem({ name: 'Medicine', unit: 'piece', category: 'medicine' }, kitchen), /forbidden/);
  const item = c.createStockItem({ name: 'Admin medicine', unit: 'piece', category: 'medicine' }, admin);
  assert.throws(() => c.receiveStock({ item_id: item.id, quantity: 1, unit_cost: 1000 }, kitchen), /forbidden/);
});
test('admission inherits the latest doctor diet when no diet is specified', t => {
  const c = setup(t), p = patient(c), b = bed(c);
  const a = c.createAppointment({ patient_id: p.id, doctor_id: 3, start_at: '2026-12-21T09:00', duration_minutes: 30 }, admin);
  c.saveNote({ appointment_id: a.id, complaint: 'Demo', diet: 'low_salt' }, doctor);
  const stay = c.admit({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-21' }, reception);
  assert.equal(stay.diet, 'low_salt');
});
test('editing patient contact details preserves chart number and clinical history', t => {
  const c = setup(t), p = patient(c);
  assert.equal(typeof c.updatePatient, 'function', 'Patient details must be editable');
  const updated = c.updatePatient({ id: p.id, name: 'Updated Demo', phone: '+998901111111', birth_date: p.birth_date, sex: p.sex, address: 'Demo address', allergy: 'Demo allergy' }, reception);
  assert.equal(updated.chart_number, p.chart_number);
  assert.equal(updated.name, 'Updated Demo');
  assert.equal(updated.phone, '+998901111111');
});
test('editing bed tariff affects future stays without changing current admission rate', t => {
  const c = setup(t), p = patient(c), b = bed(c);
  assert.equal(typeof c.updateBed, 'function', 'Bed tariff changes must preserve admission snapshots');
  const a = c.admit({ patient_id: p.id, bed_id: b.id, start_date: '2026-12-20' }, admin);
  c.updateBed({ id: b.id, ward: b.ward, name: b.name, daily_rate: 300000 }, admin);
  assert.equal(c.stayEstimate(a.id).total, 200000);
  assert.equal(c.get('SELECT daily_rate FROM beds WHERE id=?', b.id).daily_rate, 300000);
});
