import { fail } from './errors.mjs';

export function createCounterSchema(c) {
  c.db.exec(`CREATE TABLE IF NOT EXISTS counter_registrations(
    appointment_id INTEGER PRIMARY KEY REFERENCES appointments(id),
    visit_id INTEGER REFERENCES crm_visits(id),
    payment_id INTEGER REFERENCES payments(id),
    cashier_id INTEGER NOT NULL REFERENCES users(id));`);
}

export function migrateCounter(c) {
  c.tx(() => {
    const previous = c.all("SELECT id FROM users WHERE role='reception'");
    c.run("UPDATE users SET role='cashier' WHERE role='reception'");
    c.run("INSERT OR REPLACE INTO settings VALUES('counter_full_payment','1')");
    for (const u of previous) c.audit({id:0,name:'System'}, 'user.role_merge', u.id, {from:'reception',to:'cashier'});
  });
}

export function requireCounterPayment(c, appointment) {
  if (c.get('SELECT appointment_id FROM counter_registrations WHERE appointment_id=?', appointment.id)
      && c.account(appointment.patient_id).debt > 0) fail('full_payment_required',409);
}

export function receiptDetails(c, payment, visitId) {
  const requestedVisit = visitId ? c.get('SELECT id,total FROM crm_visits WHERE id=? AND patient_id=?', Number(visitId),payment.patient_id) : null;
  const visit = requestedVisit && c.account(payment.patient_id).charges === requestedVisit.total ? requestedVisit : null;
  const visits = c.all(`SELECT DISTINCT a.id,a.start_at,u.name doctor_name,u.specialty
    FROM appointments a JOIN users u ON u.id=a.doctor_id
    LEFT JOIN crm_visits v ON v.appointment_id=a.id
    WHERE a.patient_id=? AND a.status!='cancelled' ${visit ? 'AND v.id=?' : ''}
    ORDER BY a.start_at`, ...[payment.patient_id,...(visit?[visit.id]:[])]);
  const items = visit ? c.all(`SELECT service_name title,quantity,unit_price,amount FROM crm_visit_items WHERE visit_id=? ORDER BY id`,visit.id)
    : c.all(`SELECT c.title,COALESCE(i.quantity,1) quantity,COALESCE(i.unit_price,c.amount) unit_price,c.amount
      FROM charges c LEFT JOIN crm_visit_items i ON i.charge_id=c.id
      WHERE c.patient_id=? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=c.id) ORDER BY c.id`,payment.patient_id);
  return {visits,items,scope:visit?'visit':'account',service_total:visit?.total ?? c.account(payment.patient_id).charges};
}
