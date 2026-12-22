import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { catalogues } from '../public/i18n.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const file = resolve(process.argv[2] || join(root, 'data', 'clinic.sqlite'));
assert.ok(existsSync(file), 'Database must exist: ' + file);
const db = new DatabaseSync(file, { readOnly: true });
try {
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check, 'ok');
  assert.equal(db.prepare('PRAGMA foreign_key_check').all().length, 0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM stock_items WHERE quantity<0').get().n, 0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM payments WHERE amount<=0').get().n, 0);
  const overlapping = db.prepare(`SELECT a.id FROM reservations a JOIN reservations b ON a.bed_id=b.bed_id AND a.id<b.id AND a.start_date<b.end_date AND a.end_date>b.start_date WHERE a.status='reserved' AND b.status='reserved'`).all();
  assert.equal(overlapping.length, 0, 'Confirmed reservations must not overlap');
  const report = { database:file, integrity:'ok', foreign_keys:'ok', patients:db.prepare('SELECT COUNT(*) n FROM patients').get().n, visits:db.prepare('SELECT COUNT(*) n FROM appointments').get().n, beds:db.prepare('SELECT COUNT(*) n FROM beds').get().n, active_stays:db.prepare("SELECT COUNT(*) n FROM admissions WHERE status='active'").get().n, payments:db.prepare('SELECT COUNT(*) n FROM payments').get().n, productions:db.prepare('SELECT COUNT(*) n FROM productions').get().n, languages:Object.keys(catalogues), translated_labels:Object.keys(catalogues.en).length };
  const demo = db.prepare("SELECT id FROM patients WHERE name='DEMO · Sinov Bemor'").get();
  if (demo) {
    const billed=db.prepare('SELECT SUM(amount) n FROM charges WHERE patient_id=?').get(demo.id).n;
    const paid=db.prepare("SELECT SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END) n FROM payments WHERE patient_id=?").get(demo.id).n;
    report.browser_workflow={billed,net_paid:paid,balance:billed-paid};
  }
  if (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='clinical_orders'").get()) {
    report.application='DiHome Medical Hospital';
    report.active_accounts=db.prepare('SELECT COUNT(*) n FROM users WHERE active=1').get().n;
    report.personal_accounts=db.prepare("SELECT value FROM settings WHERE key='accounts_personalized'").get()?.value==='1';
    report.approvals=db.prepare('SELECT COUNT(*) n FROM approval_requests').get().n;
    report.executed_approvals=db.prepare("SELECT COUNT(*) n FROM approval_requests WHERE status='executed'").get().n;
    report.audit_records=db.prepare('SELECT COUNT(*) n FROM audit').get().n;
    const immutable=db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='trigger' AND name LIKE 'immutable_%'").get().n;report.immutable_triggers=immutable;assert.equal(immutable,18);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM approval_requests WHERE status='executed' AND (reviewed_by IS NULL OR execution_id IS NULL OR reviewed_by=requested_by)").get().n,0);
    report.active_services=db.prepare('SELECT COUNT(*) n FROM services WHERE active=1').get().n;
    report.active_doctors=db.prepare("SELECT COUNT(*) n FROM users WHERE active=1 AND role='doctor'").get().n;
    report.departments=db.prepare('SELECT COUNT(*) n FROM departments').get().n;
    report.clinical_orders=db.prepare('SELECT COUNT(*) n FROM clinical_orders').get().n;
    report.results=db.prepare('SELECT COUNT(*) n FROM order_results').get().n;
    report.prescriptions=db.prepare('SELECT COUNT(*) n FROM prescriptions').get().n;
    report.observations=db.prepare('SELECT COUNT(*) n FROM vitals').get().n;
    report.immutable_receipts=db.prepare('SELECT COUNT(*) n FROM receipt_snapshots').get().n;
    report.closed_shifts=db.prepare("SELECT COUNT(*) n FROM cash_shifts WHERE status='closed'").get().n;
    assert.equal(db.prepare("SELECT COUNT(*) n FROM clinical_orders o WHERE o.status='completed' AND NOT EXISTS(SELECT 1 FROM order_results r WHERE r.order_id=o.id)").get().n,0);
    for(const row of db.prepare('SELECT * FROM receipt_snapshots').all()) {
      const snapshot=JSON.parse(row.snapshot);
      assert.equal(snapshot.payment.id,row.payment_id);assert.equal(snapshot.number,row.number);
    }
    const liveDemo=db.prepare("SELECT id,chart_number FROM patients WHERE name='DEMO · DiHome Sinov'").get();
    if(liveDemo){
      const billed=db.prepare('SELECT COALESCE(SUM(c.amount),0) n FROM charges c WHERE c.patient_id=? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=c.id)').get(liveDemo.id).n;
      const paid=db.prepare("SELECT COALESCE(SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END),0) n FROM payments WHERE patient_id=?").get(liveDemo.id).n;
      report.dihome_browser_workflow={chart:liveDemo.chart_number,billed,net_paid:paid,debt:Math.max(0,billed-paid),credit:Math.max(0,paid-billed)};
    }
  }
  if(db.prepare("SELECT name FROM sqlite_master WHERE name='crm_visits'").get()) {
    assert.equal(db.prepare('SELECT COUNT(*) n FROM crm_visits v WHERE v.total!=(SELECT COALESCE(SUM(i.amount),0) FROM crm_visit_items i WHERE i.visit_id=v.id)').get().n,0,'Visit items must match their recorded total');
    assert.equal(db.prepare('SELECT COUNT(*) n FROM crm_visit_items WHERE amount!=quantity*unit_price').get().n,0,'Item multiplication must match');
    assert.equal(db.prepare('SELECT COUNT(*) n FROM crm_visit_items i JOIN charges c ON c.id=i.charge_id JOIN crm_visits v ON v.id=i.visit_id WHERE c.patient_id!=v.patient_id OR c.amount!=i.amount').get().n,0,'Visit charge must belong to the same patient and amount');
    assert.equal(db.prepare('SELECT COUNT(*) n FROM charge_attributions a JOIN charges c ON c.id=a.charge_id JOIN crm_visits v ON v.id=a.visit_id WHERE c.patient_id!=v.patient_id OR a.doctor_id!=v.doctor_id').get().n,0);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM payment_attributions a JOIN payments p ON p.id=a.payment_id JOIN crm_visits v ON v.id=a.visit_id WHERE p.patient_id!=v.patient_id OR a.doctor_id!=v.doctor_id').get().n,0);
    report.crm={visits:db.prepare('SELECT COUNT(*) n FROM crm_visits').get().n,items:db.prepare('SELECT COUNT(*) n FROM crm_visit_items').get().n,attributed_charges:db.prepare('SELECT COUNT(*) n FROM charge_attributions').get().n,attributed_payments:db.prepare('SELECT COUNT(*) n FROM payment_attributions').get().n,scheduled_returns:db.prepare("SELECT COUNT(*) n FROM followups WHERE status='scheduled'").get().n,notifications:db.prepare('SELECT COUNT(*) n FROM crm_notifications').get().n};
    const p=db.prepare("SELECT id,chart_number FROM patients WHERE name='DEMO · CRM Sinov'").get();
    if(p){const billed=db.prepare('SELECT COALESCE(SUM(c.amount),0) n FROM charges c WHERE c.patient_id=? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=c.id)').get(p.id).n,paid=db.prepare("SELECT COALESCE(SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END),0) n FROM payments WHERE patient_id=?").get(p.id).n;report.crm_browser_workflow={chart:p.chart_number,billed,paid,debt:Math.max(0,billed-paid),credit:Math.max(0,paid-billed)};}
  }
  console.log(JSON.stringify(report,null,2));
} finally { db.close(); }
