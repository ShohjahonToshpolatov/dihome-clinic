import test from "node:test";
import assert from "node:assert/strict";
import { Clinic } from "../src/clinic.mjs";
import { migrateCrmAttribution } from "../src/crm.mjs";
const owner = { id: 1, name: "Owner", role: "admin" },
  doc = { id: 3, name: "Doctor", role: "doctor" },
  rec = { id: 2, role: "reception", name: "Reception" };
function setup(t) {
  const c = new Clinic({
    seed: false,
    now: () => new Date("2026-12-22T07:00:00Z"),
  });
  t.after(() => c.close());
  c.run(
    "INSERT INTO services(name,price,kind,department_code) VALUES('DEMO consultation',100000,'consultation','lor'),('DEMO procedure',50000,'procedure','lor')",
  );
  return { c, s: c.all("SELECT * FROM services WHERE name LIKE 'DEMO %'") };
}
const patient = {
  name: "DEMO CRM patient",
  sex: "female",
  phone: "+998900000001",
};
const data = (s, more = {}) => ({
  patient,
  doctor_id: 3,
  visit_at: "2026-12-22T10:00",
  items: [
    { service_id: s[0].id, quantity: 1 },
    { service_id: s[1].id, quantity: 2 },
  ],
  request_id: "crm-one",
  ...more,
});
test("doctor-specific tariffs are owner-controlled and affect new appointments", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.saveDoctorTariffs, "function");
  c.saveDoctorTariffs(
    {
      doctor_id: 3,
      services: [{ service_id: s[0].id, enabled: true, price: 120000 }],
    },
    owner,
  );
  const p = c.createPatient(patient, owner),
    a = c.createAppointment(
      {
        patient_id: p.id,
        doctor_id: 3,
        service_id: s[0].id,
        start_at: "2026-12-22T10:00",
        duration_minutes: 30,
      },
      owner,
    );
  assert.equal(c.account(p.id).charges, 120000);
  assert.throws(
    () => c.saveDoctorTariffs({ doctor_id: 3, services: [] }, doc),
    /forbidden/,
  );
  assert.equal(a.doctor_id, 3);
});
test("one quick visit atomically registers patient, multiple services and partial payment", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  const v = c.createCrmVisit(
    data(s, {
      payment: { amount: 80000, method: "cash" },
      next_visit_date: "2026-12-29",
    }),
    owner,
  );
  assert.equal(v.total, 200000);
  assert.equal(v.items.length, 2);
  assert.equal(c.account(v.patient_id).debt, 120000);
  assert.equal(c.crmVisit(v.id, owner).payment.amount, 80000);
  assert.equal(c.crmState(owner).followups.length, 1);
  const same = c.createCrmVisit(
    data(s, {
      payment: { amount: 80000, method: "cash" },
      next_visit_date: "2026-12-29",
    }),
    owner,
  );
  assert.equal(same.id, v.id);
  assert.equal(c.get("SELECT COUNT(*) n FROM patients").n, 1);
});
test("a failed payment rolls back patient appointment charges and visit", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  assert.throws(
    () =>
      c.createCrmVisit(
        data(s, { payment: { amount: 80000, method: "invalid" } }),
        owner,
      ),
    /invalid_method/,
  );
  assert.equal(c.get("SELECT COUNT(*) n FROM patients").n, 0);
  assert.equal(c.get("SELECT COUNT(*) n FROM charges").n, 0);
});
test("doctor records own new patient but cannot bill another doctor or take money", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  const v = c.createCrmVisit(data(s), doc);
  assert.equal(c.patientDetail(v.patient_id, doc).patient.name, patient.name);
  assert.throws(
    () =>
      c.createCrmVisit(
        data(s, { doctor_id: 8, request_id: "other-doctor" }),
        doc,
      ),
    /forbidden/,
  );
  assert.throws(
    () =>
      c.createCrmVisit(
        data(s, {
          request_id: "doctor-cash",
          payment: { amount: 1, method: "cash" },
        }),
        doc,
      ),
    /forbidden/,
  );
});
test("recording an already charged appointment preserves its posted price without double billing", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  const p = c.createPatient(patient, owner),
    a = c.createAppointment(
      {
        patient_id: p.id,
        doctor_id: 3,
        service_id: s[0].id,
        start_at: "2026-12-22T10:00",
        duration_minutes: 30,
      },
      owner,
    );
  c.run("UPDATE services SET price=200000 WHERE id=?", s[0].id);
  const v = c.createCrmVisit(
    data(s, { patient: undefined, patient_id: p.id, appointment_id: a.id }),
    owner,
  );
  assert.equal(v.total, 200000);
  assert.equal(c.account(p.id).charges, 200000);
  assert.equal(
    c.get("SELECT COUNT(*) n FROM charges WHERE patient_id=?", p.id).n,
    2,
  );
});
test("diagnostic services create an order and only one corresponding charge", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  const lab = c.get("SELECT * FROM services WHERE kind='laboratory' LIMIT 1"),
    v = c.createCrmVisit(
      data(s, { items: [{ service_id: lab.id, quantity: 1 }] }),
      doc,
    );
  assert.equal(c.get("SELECT COUNT(*) n FROM clinical_orders").n, 1);
  assert.equal(c.account(v.patient_id).charges, lab.price);
  assert.equal(v.items[0].amount, lab.price);
});
test("return visit completes older reminder and doctors only see own reminders", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  const v = c.createCrmVisit(
    data(s, { visit_at: "2026-12-01T10:00", next_visit_date: "2026-12-10" }),
    doc,
  );
  assert.equal(c.crmState(doc).followups[0].overdue, true);
  const other = { id: 8, role: "doctor", name: "Other" };
  assert.equal(c.crmState(other).followups.length, 0);
  c.createCrmVisit(
    data(s, {
      patient: undefined,
      patient_id: v.patient_id,
      visit_at: "2026-12-22T10:00",
      request_id: "return",
    }),
    doc,
  );
  assert.equal(c.crmState(doc).followups.length, 0);
});
test("owner voids a visit with a reason while preserving all posted records", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  const v = c.createCrmVisit(
    data(s, { payment: { amount: 200000, method: "cash" } }),
    owner,
  );
  assert.throws(
    () => c.voidCrmVisit({ id: v.id, reason: "Demo" }, doc),
    /forbidden/,
  );
  c.voidCrmVisit({ id: v.id, reason: "Demo correction" }, owner);
  assert.equal(c.account(v.patient_id).charges, 0);
  assert.equal(c.account(v.patient_id).credit, 200000);
  assert.equal(c.get("SELECT COUNT(*) n FROM charges").n, 2);
  assert.equal(c.crmVisit(v.id, owner).status, "voided");
});
test("doctor financial reports expose only that doctors attributed payments", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  const v = c.createCrmVisit(
    data(s, { payment: { amount: 100000, method: "cash" } }),
    owner,
  );
  const r = c.crmReport({ from: "2026-12-01", to: "2026-12-31" }, doc);
  assert.equal(r.received, 100000);
  assert.equal(r.billed, 200000);
  assert.ok(r.payments.every((p) => p.doctor_id === 3));
  assert.equal(
    c.crmReport(
      { from: "2026-12-01", to: "2026-12-31" },
      { id: 8, role: "doctor" },
    ).received,
    0,
  );
  assert.throws(() => c.crmReport({ doctor_id: 8 }, doc), /forbidden/);
  assert.equal(c.crmVisit(v.id, rec).notes, undefined);
});
test("quick visit payload retries with changed items are rejected", (t) => {
  const { c, s } = setup(t);
  assert.equal(typeof c.createCrmVisit, "function");
  c.createCrmVisit(data(s), owner);
  assert.throws(
    () =>
      c.createCrmVisit(
        data(s, { items: [{ service_id: s[0].id, quantity: 1 }] }),
        owner,
      ),
    /request_conflict/,
  );
});

test("performance includes examinations completed before the CRM workspace existed", (t) => {
  const { c, s } = setup(t),
    p = c.createPatient(patient, owner),
    a = c.createAppointment(
      {
        patient_id: p.id,
        doctor_id: 3,
        service_id: s[0].id,
        start_at: "2026-12-22T09:00",
        duration_minutes: 30,
      },
      owner,
    );
  c.saveNote({ appointment_id: a.id, complaint: "Demo exam" }, doc);
  assert.equal(
    c.crmReport({ from: "2026-12-01", to: "2026-12-31" }, doc).visits,
    1,
  );
});
test("a previously charged service remains recordable after it is removed from new tariffs", (t) => {
  const { c, s } = setup(t),
    p = c.createPatient(patient, owner),
    a = c.createAppointment(
      {
        patient_id: p.id,
        doctor_id: 3,
        service_id: s[0].id,
        start_at: "2026-12-22T09:00",
        duration_minutes: 30,
      },
      owner,
    );
  c.saveDoctorTariffs({ doctor_id: 3, services: [] }, owner);
  const v = c.createCrmVisit(
    data(s, {
      patient: undefined,
      patient_id: p.id,
      appointment_id: a.id,
      items: [{ service_id: s[0].id, quantity: 1 }],
    }),
    owner,
  );
  assert.equal(v.total, 100000);
  assert.equal(c.account(p.id).charges, 100000);
});

test("legacy clinician-ordered tests are attributed without changing existing charges", (t) => {
  const { c } = setup(t),
    p = c.createPatient(patient, owner),
    s = c.get("SELECT * FROM services WHERE kind='laboratory' LIMIT 1"),
    o = c.createOrder(
      { patient_id: p.id, service_id: s.id, request_id: "legacy-order" },
      owner,
    );
  c.run("UPDATE clinical_orders SET ordered_by=3 WHERE id=?", o.id);
  c.run("DELETE FROM settings WHERE key='crm_attributions_v2'");
  const before = c.all("SELECT * FROM charges");
  migrateCrmAttribution(c);
  assert.equal(c.doctorAccount(p.id, 3).charges, s.price);
  assert.deepEqual(c.all("SELECT * FROM charges"), before);
});
test("visit performance uses the performed date while retaining the original booked time", (t) => {
  const { c, s } = setup(t),
    p = c.createPatient(patient, owner),
    a = c.createAppointment(
      {
        patient_id: p.id,
        doctor_id: 3,
        service_id: s[0].id,
        start_at: "2026-12-23T09:00",
        duration_minutes: 30,
      },
      owner,
    );
  c.createCrmVisit(
    data(s, {
      patient: undefined,
      patient_id: p.id,
      appointment_id: a.id,
      items: [{ service_id: s[0].id, quantity: 1 }],
    }),
    owner,
  );
  assert.equal(
    c.crmReport({ from: "2026-12-22", to: "2026-12-22" }, doc).visits,
    1,
  );
  assert.equal(
    c.crmReport({ from: "2026-12-23", to: "2026-12-23" }, doc).visits,
    0,
  );
  assert.equal(
    c.get("SELECT start_at FROM appointments WHERE id=?", a.id).start_at,
    a.start_at,
  );
});
test("a multi-doctor patient payment can explicitly target the responsible doctor", (t) => {
  const { c, s } = setup(t),
    p = c.createPatient(patient, owner), other=c.get("SELECT id FROM users WHERE role='doctor' AND active=1 AND id!=3 LIMIT 1");
  c.createAppointment(
    {
      patient_id: p.id,
      doctor_id: 3,
      service_id: s[0].id,
      start_at: "2026-12-22T09:00",
      duration_minutes: 30,
    },
    owner,
  );
  c.createAppointment(
    {
      patient_id: p.id,
      doctor_id: other.id,
      start_at: "2026-12-22T10:00",
      duration_minutes: 30,
    },
    owner,
  );
  c.payment(
    {
      patient_id: p.id,
      doctor_id: 3,
      amount: 70000,
      kind: "payment",
      method: "cash",
      request_id: "target-doctor",
    },
    owner,
  );
  assert.equal(
    c.crmReport({ from: "2026-12-22", to: "2026-12-22" }, doc).received,
    70000,
  );
  assert.equal(
    c.crmReport(
      { from: "2026-12-22", to: "2026-12-22" },
      { id: other.id, role: "doctor" },
    ).received,
    0,
  );
});
