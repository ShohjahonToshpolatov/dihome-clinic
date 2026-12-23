import { createCounterSchema, migrateCounter, requireCounterPayment, receiptDetails } from "./counter.mjs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { extendSchema, applyDiHomeProfile } from "./profile.mjs";

import { ClinicError, fail, permit } from "./errors.mjs";
import { CrmMethods, extendCrmSchema, migrateCrmAttribution } from "./crm.mjs";
export { ClinicError, fail, permit };
export const roles = [
  "admin",
  "manager",
  "doctor",
  "nurse",
  "cashier",
  "kitchen",
  "laboratory",
  "diagnostics",
];
const finance = ["admin", "manager", "cashier"];
const front = ["admin", "manager", "reception", "cashier"];
const wards = [...front, "nurse"];
const stock = ["admin", "manager", "kitchen", "nurse"];
function text(value, field, limit = 250) {
  if (typeof value !== "string" || !value.trim()) fail(`${field}_required`);
  if (value.length > limit) fail("text_too_long");
  return value.trim();
}
function money(value, zero = false) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < (zero ? 0 : 1) || n > 1e12)
    fail("invalid_amount");
  return n;
}
function qty(value) {
  const n = Number(value);
  if (
    !Number.isFinite(n) ||
    n <= 0 ||
    n > 1e6 ||
    Math.abs(n * 1000 - Math.round(n * 1000)) > 0.00001
  )
    fail("invalid_quantity");
  return Math.round(n * 1000);
}
export function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    fail("invalid_date");
  const d = new Date(value + "T00:00:00Z");
  if (!Number.isFinite(+d) || d.toISOString().slice(0, 10) !== value)
    fail("invalid_date");
  return value;
}
const days = (start, end) =>
  Math.round((Date.parse(end) - Date.parse(start)) / 86400000);
const addDay = (value) =>
  new Date(Date.parse(value) + 86400000).toISOString().slice(0, 10);

export class Clinic extends CrmMethods {
  constructor({ file = ":memory:", seed = true, now = () => new Date(), production = false } = {}) {
    super();
    this.now = now;
    this.production = production;
    if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db
      .exec(`PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,username TEXT UNIQUE NOT NULL,name TEXT NOT NULL,role TEXT NOT NULL,specialty TEXT DEFAULT '',password_hash TEXT,active INTEGER NOT NULL DEFAULT 1);
      CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),csrf TEXT NOT NULL,expires_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS patients(id INTEGER PRIMARY KEY,chart_number TEXT UNIQUE NOT NULL,name TEXT NOT NULL,phone TEXT NOT NULL DEFAULT '',birth_date TEXT,sex TEXT NOT NULL,address TEXT DEFAULT '',allergy TEXT DEFAULT '',created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS services(id INTEGER PRIMARY KEY,name TEXT NOT NULL,price INTEGER NOT NULL CHECK(price>=0),active INTEGER DEFAULT 1);
      CREATE TABLE IF NOT EXISTS appointments(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),doctor_id INTEGER NOT NULL REFERENCES users(id),start_at TEXT NOT NULL,end_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'waiting',service_id INTEGER REFERENCES services(id),created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS notes(id INTEGER PRIMARY KEY,appointment_id INTEGER UNIQUE NOT NULL REFERENCES appointments(id),patient_id INTEGER NOT NULL REFERENCES patients(id),doctor_id INTEGER NOT NULL REFERENCES users(id),complaint TEXT NOT NULL,diagnosis TEXT DEFAULT '',treatment TEXT DEFAULT '',diet TEXT DEFAULT 'standard',updated_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS beds(id INTEGER PRIMARY KEY,ward TEXT NOT NULL,name TEXT UNIQUE NOT NULL,daily_rate INTEGER NOT NULL CHECK(daily_rate>=0),active INTEGER DEFAULT 1);
      CREATE TABLE IF NOT EXISTS reservations(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),bed_id INTEGER NOT NULL REFERENCES beds(id),start_date TEXT NOT NULL,end_date TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'reserved',created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS admissions(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),bed_id INTEGER NOT NULL REFERENCES beds(id),reservation_id INTEGER REFERENCES reservations(id),start_date TEXT NOT NULL,end_date TEXT,status TEXT NOT NULL DEFAULT 'active',diet TEXT NOT NULL DEFAULT 'standard');
      CREATE UNIQUE INDEX IF NOT EXISTS one_active_stay ON admissions(patient_id) WHERE status='active';
      CREATE TABLE IF NOT EXISTS bed_segments(id INTEGER PRIMARY KEY,admission_id INTEGER NOT NULL REFERENCES admissions(id),bed_id INTEGER NOT NULL REFERENCES beds(id),bed_name TEXT NOT NULL,daily_rate INTEGER NOT NULL,start_date TEXT NOT NULL,end_date TEXT);
      CREATE TABLE IF NOT EXISTS charges(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),title TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),category TEXT NOT NULL,source_key TEXT UNIQUE,created_at TEXT NOT NULL,actor_id INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS payments(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),amount INTEGER NOT NULL CHECK(amount>0),kind TEXT NOT NULL,method TEXT NOT NULL,request_id TEXT UNIQUE NOT NULL,created_at TEXT NOT NULL,actor_id INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS stock_items(id INTEGER PRIMARY KEY,name TEXT UNIQUE NOT NULL,unit TEXT NOT NULL,category TEXT NOT NULL,quantity INTEGER NOT NULL DEFAULT 0 CHECK(quantity>=0),minimum INTEGER NOT NULL DEFAULT 0,unit_cost INTEGER NOT NULL DEFAULT 0);
      CREATE TABLE IF NOT EXISTS stock_moves(id INTEGER PRIMARY KEY,item_id INTEGER NOT NULL REFERENCES stock_items(id),quantity INTEGER NOT NULL,unit_cost INTEGER NOT NULL,reason TEXT NOT NULL,patient_id INTEGER REFERENCES patients(id),created_at TEXT NOT NULL,actor_id INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS expenses(id INTEGER PRIMARY KEY,category TEXT NOT NULL,title TEXT NOT NULL,amount INTEGER NOT NULL CHECK(amount>0),date TEXT NOT NULL,created_at TEXT NOT NULL,actor_id INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS recipes(id INTEGER PRIMARY KEY,name TEXT NOT NULL,diet TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS recipe_items(recipe_id INTEGER NOT NULL REFERENCES recipes(id),item_id INTEGER NOT NULL REFERENCES stock_items(id),quantity INTEGER NOT NULL CHECK(quantity>0),PRIMARY KEY(recipe_id,item_id));
      CREATE TABLE IF NOT EXISTS productions(id INTEGER PRIMARY KEY,recipe_id INTEGER NOT NULL REFERENCES recipes(id),portions INTEGER NOT NULL CHECK(portions>0),cost INTEGER NOT NULL,unit_cost INTEGER NOT NULL,request_id TEXT UNIQUE NOT NULL,created_at TEXT NOT NULL,actor_id INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,actor_id INTEGER NOT NULL,actor_name TEXT NOT NULL,action TEXT NOT NULL,entity_id TEXT NOT NULL,created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS appointment_schedule ON appointments(doctor_id,start_at,end_at);
      CREATE INDEX IF NOT EXISTS reservation_dates ON reservations(bed_id,start_date,end_date);
      CREATE INDEX IF NOT EXISTS patient_charges ON charges(patient_id);
      CREATE INDEX IF NOT EXISTS patient_payments ON payments(patient_id);
      CREATE INDEX IF NOT EXISTS expense_date ON expenses(date);`);
    extendSchema(this);
    extendCrmSchema(this);
    createCounterSchema(this);
    this.run(
      "INSERT OR IGNORE INTO settings VALUES('clinic_name','Shifo Clinic')",
    );
    this.run(
      "INSERT OR IGNORE INTO settings VALUES('phone','+998 71 000 00 00')",
    );
    this.run(
      "INSERT OR IGNORE INTO settings VALUES('address','Toshkent · Demo klinika')",
    );
    if (seed && this.get("SELECT value FROM settings WHERE key='production_initialized'")) {
      this.close();
      throw new Error("Refusing to seed a production database.");
    }
    const staff = [
      [1, "admin", "Klinika administratori", "admin", ""],
      [2, "reception", "Madina Karimova", "reception", ""],
      [3, "doctor", "Dr. Aziz Rahimov", "doctor", "LOR"],
      [4, "kitchen", "Oshxona xodimi", "kitchen", ""],
      [5, "nurse", "Dilnoza Saidova", "nurse", ""],
      [6, "cashier", "Kassir", "cashier", ""],
      [7, "manager", "Klinika rahbari", "manager", ""],
      [8, "doctor2", "Dr. Umida Sobirova", "doctor", "Terapevt"],
    ];
    for (const row of (production ? staff.slice(0, 1) : staff))
      this.run(
        "INSERT OR IGNORE INTO users(id,username,name,role,specialty) VALUES(?,?,?,?,?)",
        ...row,
      );
    if (seed && !this.get("SELECT value FROM settings WHERE key='demo_seeded'"))
      this.seed();
    this.applyProfile();
    migrateCrmAttribution(this);
    migrateCounter(this);
  }
  applyProfile() {
    applyDiHomeProfile(this);
  }
  close() {
    this.db.close();
  }
  get(sql, ...params) {
    return this.db.prepare(sql).get(...params);
  }
  all(sql, ...params) {
    return this.db.prepare(sql).all(...params);
  }
  run(sql, ...params) {
    const r = this.db.prepare(sql).run(...params);
    return Number(r.lastInsertRowid);
  }
  stamp() {
    return this.now().toISOString();
  }
  today() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tashkent",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(this.now());
  }
  tx(fn) {
    const depth = this.transactionDepth || 0,
      name = "clinic_" + depth;
    this.db.exec(depth ? "SAVEPOINT " + name : "BEGIN IMMEDIATE");
    this.transactionDepth = depth + 1;
    try {
      const result = fn();
      this.db.exec(depth ? "RELEASE SAVEPOINT " + name : "COMMIT");
      return result;
    } catch (error) {
      this.db.exec(depth ? "ROLLBACK TO SAVEPOINT " + name : "ROLLBACK");
      if (depth) this.db.exec("RELEASE SAVEPOINT " + name);
      throw error;
    } finally {
      this.transactionDepth = depth;
    }
  }

  audit(actor, action, id, details = {}) {
    this.run(
      "INSERT INTO audit(actor_id,actor_name,action,entity_id,created_at,details) VALUES(?,?,?,?,?,?)",
      actor.id,
      actor.name,
      action,
      String(id),
      this.stamp(),
      JSON.stringify(details),
    );
    const important = {
      "payment.payment": "payment",
      "payment.deposit": "payment",
      "payment.refund": "refund",
      "charge.void": "charge_void",
      "expense.create": "expense",
      "doctor.tariffs": "tariff",
      "service.save": "tariff",
      "approval.request": "approval",
      "approval.rejected": "approval",
      "user.status": "user_status",
    };
    if (important[action])
      this.crmNotify(important[action], action, {
        entity_id: String(id),
        actor_name: actor.name,
      });
  }
  requirePatient(id) {
    const p = this.get("SELECT * FROM patients WHERE id=?", Number(id));
    if (!p) fail("patient_not_found", 404);
    return p;
  }
  getPatient(id) {
    return this.requirePatient(id);
  }
  createPatient(data, actor, clinicalVisit = false) {
    permit(actor, clinicalVisit ? [...front, "doctor"] : front);
    const name = text(data.name, "name", 150);
    const birth = data.birth_date ? date(data.birth_date) : null;
    if (birth && birth > this.today()) fail("invalid_date");
    if (!["male", "female", "other"].includes(data.sex)) fail("invalid_sex");
    const phone = String(data.phone || "")
      .trim()
      .slice(0, 30);
    return this.tx(() => {
      const id = this.run(
        "INSERT INTO patients(chart_number,name,phone,birth_date,sex,address,allergy,created_at) VALUES(?,?,?,?,?,?,?,?)",
        randomUUID(),
        name,
        phone,
        birth,
        data.sex,
        String(data.address || "").slice(0, 500),
        String(data.allergy || "").slice(0, 1000),
        this.stamp(),
      );
      this.run(
        "UPDATE patients SET chart_number=? WHERE id=?",
        "DH-" + String(id).padStart(5, "0"),
        id,
      );
      this.audit(actor, "patient.create", id);
      return this.getPatient(id);
    });
  }
  createAppointment(data, actor) {
    permit(actor, front);
    this.requirePatient(data.patient_id);
    const clinician = this.get(
      "SELECT * FROM users WHERE id=? AND role='doctor' AND active=1",
      Number(data.doctor_id),
    );
    if (!clinician) fail("doctor_not_found");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(data.start_at || ""))
      fail("invalid_date");
    date(data.start_at.slice(0, 10));
    const minutes = Number(data.duration_minutes || 30);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 240)
      fail("invalid_duration");
    const start = new Date(data.start_at + ":00+05:00");
    if (!Number.isFinite(+start)) fail("invalid_date");
    const startAt = start.toISOString(),
      endAt = new Date(+start + minutes * 60000).toISOString();
    const localEnd = new Date(
      +start + minutes * 60000 + 5 * 3600000,
    ).toISOString();
    const weekday = new Date(
      data.start_at.slice(0, 10) + "T12:00:00Z",
    ).getUTCDay();
    if (
      !clinician.work_days.split(",").includes(String(weekday)) ||
      data.start_at.slice(11) < clinician.work_start ||
      localEnd.slice(11, 16) > clinician.work_end ||
      localEnd.slice(0, 10) !== data.start_at.slice(0, 10)
    )
      fail("outside_schedule");
    return this.tx(() => {
      if (
        this.get(
          "SELECT id FROM appointments WHERE doctor_id=? AND status!='cancelled' AND start_at<? AND end_at>?",
          Number(data.doctor_id),
          endAt,
          startAt,
        )
      )
        fail("doctor_busy", 409);
      const service = data.service_id
        ? this.get(
            "SELECT * FROM services WHERE id=? AND active=1",
            Number(data.service_id),
          )
        : null;
      if (data.service_id && !service) fail("service_not_found");
      if (service && ["laboratory", "diagnostic"].includes(service.kind))
        fail("invalid_order_service");
      const id = this.run(
        "INSERT INTO appointments(patient_id,doctor_id,start_at,end_at,service_id,created_at) VALUES(?,?,?,?,?,?)",
        Number(data.patient_id),
        Number(data.doctor_id),
        startAt,
        endAt,
        service?.id || null,
        this.stamp(),
      );
      const tariff = service
        ? this.resolveDoctorService(clinician.id, service.id)
        : null;
      if (tariff?.price) {
        const charge = this.insertCharge(
          {
            patient_id: data.patient_id,
            title: service.name,
            amount: tariff.price,
            category: "consultation",
            source_key: `appointment:${id}`,
          },
          actor,
        );
        this.attributeCharge(charge.id, clinician.id);
      }
      if (actor.role === "cashier") this.run("INSERT INTO counter_registrations(appointment_id,cashier_id) VALUES(?,?)", id, actor.id);
      this.audit(actor, "appointment.create", id);
      return this.get("SELECT * FROM appointments WHERE id=?", id);
    });
  }
  updatePatient(data, actor) {
    permit(actor, front);
    const before = this.requirePatient(data.id);
    const name = text(data.name, "name", 150),
      birth = data.birth_date ? date(data.birth_date) : null;
    if (birth && birth > this.today()) fail("invalid_date");
    if (!["male", "female", "other"].includes(data.sex)) fail("invalid_sex");
    return this.tx(() => {
      this.run(
        "UPDATE patients SET name=?,phone=?,birth_date=?,sex=?,address=?,allergy=? WHERE id=?",
        name,
        String(data.phone || "").slice(0, 30),
        birth,
        data.sex,
        String(data.address || "").slice(0, 500),
        String(data.allergy || "").slice(0, 1000),
        Number(data.id),
      );
      this.audit(actor, "patient.update", data.id, {
        before,
        after: this.getPatient(data.id),
      });
      return this.getPatient(data.id);
    });
  }
  appointmentStatus(id, status, actor, reason = "") {
    permit(actor, [...front, "doctor"]);
    if (!["waiting", "in_progress", "completed", "cancelled"].includes(status))
      fail("invalid_status");
    const a = this.get("SELECT * FROM appointments WHERE id=?", Number(id));
    if (!a) fail("not_found", 404);
    if (actor.role === "doctor" && a.doctor_id !== actor.id)
      fail("forbidden", 403);
    if (
      (a.status === "cancelled" && status !== "cancelled") ||
      (a.status === "completed" && status !== "completed")
    )
      fail("visit_finalized", 409);
    if (actor.role === "cashier" && ["in_progress", "completed"].includes(status)) fail("forbidden", 403);
    if (["in_progress", "completed"].includes(status)) requireCounterPayment(this, a);
    return this.tx(() => {
      const charge = this.get(
        "SELECT id FROM charges WHERE source_key=?",
        `appointment:${a.id}`,
      );
      if (status === "cancelled" && this.get("SELECT id FROM crm_visits WHERE appointment_id=? AND status!='voided'", a.id)) fail("charged_visit_cancel",409);
      if (status === "cancelled" && charge) {
        if (actor.role !== "admin") fail("charged_visit_cancel", 409);
        this.insertVoid(charge.id, text(reason, "reason", 1000), actor);
      }
      this.run("UPDATE appointments SET status=? WHERE id=?", status, a.id);
      this.run("UPDATE crm_visits SET status=? WHERE appointment_id=? AND status!='voided'", status, a.id);
      this.audit(actor, "appointment.status", a.id);
      return { ok: true };
    });
  }
  rescheduleAppointment(data, actor) {
    permit(actor, front);
    const a = this.get(
      "SELECT * FROM appointments WHERE id=?",
      Number(data.id),
    );
    if (!a) fail("not_found", 404);
    if (a.status !== "waiting") fail("visit_finalized", 409);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(data.start_at || ""))
      fail("invalid_date");
    date(data.start_at.slice(0, 10));
    const minutes = Number(data.duration_minutes || 30);
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 240)
      fail("invalid_duration");
    const start = new Date(data.start_at + ":00+05:00");
    if (!Number.isFinite(+start)) fail("invalid_date");
    const clinician = this.get(
      "SELECT * FROM users WHERE id=? AND active=1",
      a.doctor_id,
    );
    if (!clinician) fail("doctor_not_found");
    const localEnd = new Date(
        +start + minutes * 60000 + 5 * 3600000,
      ).toISOString(),
      weekday = new Date(data.start_at.slice(0, 10) + "T12:00:00Z").getUTCDay();
    if (
      !clinician.work_days.split(",").includes(String(weekday)) ||
      data.start_at.slice(11) < clinician.work_start ||
      localEnd.slice(11, 16) > clinician.work_end ||
      localEnd.slice(0, 10) !== data.start_at.slice(0, 10)
    )
      fail("outside_schedule");
    const end = new Date(+start + minutes * 60000).toISOString();
    return this.tx(() => {
      if (
        this.get(
          "SELECT id FROM appointments WHERE doctor_id=? AND id!=? AND status!='cancelled' AND start_at<? AND end_at>?",
          a.doctor_id,
          a.id,
          end,
          start.toISOString(),
        )
      )
        fail("doctor_busy", 409);
      this.run(
        "UPDATE appointments SET start_at=?,end_at=? WHERE id=?",
        start.toISOString(),
        end,
        a.id,
      );
      this.audit(actor, "appointment.reschedule", a.id);
      return { ok: true };
    });
  }
  saveNote(data, actor) {
    permit(actor, ["admin", "doctor"]);
    const a = this.get(
      "SELECT * FROM appointments WHERE id=?",
      Number(data.appointment_id),
    );
    if (!a) fail("not_found", 404);
    if (actor.role === "doctor" && a.doctor_id !== actor.id)
      fail("forbidden", 403);
    if (a.status === "cancelled") fail("visit_finalized", 409);
    requireCounterPayment(this, a);
    const complaint = text(data.complaint, "complaint", 5000);
    for (const field of ["diagnosis", "treatment"])
      if (String(data[field] || "").length > 10000) fail("text_too_long");
    const diet = this.validateDiet(data.diet || "standard");
    return this.tx(() => {
      this.run(
        `INSERT INTO notes(appointment_id,patient_id,doctor_id,complaint,diagnosis,treatment,diet,updated_at) VALUES(?,?,?,?,?,?,?,?)
        ON CONFLICT(appointment_id) DO UPDATE SET complaint=excluded.complaint,diagnosis=excluded.diagnosis,treatment=excluded.treatment,diet=excluded.diet,updated_at=excluded.updated_at`,
        a.id,
        a.patient_id,
        a.doctor_id,
        complaint,
        data.diagnosis || "",
        data.treatment || "",
        diet,
        this.stamp(),
      );
      const saved = this.get(
        "SELECT * FROM notes WHERE appointment_id=?",
        a.id,
      );
      this.run(
        "INSERT INTO note_versions(note_id,snapshot,actor_id,created_at) VALUES(?,?,?,?)",
        saved.id,
        JSON.stringify(saved),
        actor.id,
        this.stamp(),
      );
      this.run("UPDATE appointments SET status='completed' WHERE id=?", a.id);
      this.run("UPDATE crm_visits SET status='completed' WHERE appointment_id=? AND status!='voided'", a.id);
      this.run(
        "UPDATE admissions SET diet=? WHERE patient_id=? AND status='active'",
        diet,
        a.patient_id,
      );
      this.audit(actor, "note.save", a.id, {
        note_id: saved.id,
        versions: this.get(
          "SELECT COUNT(*) n FROM note_versions WHERE note_id=?",
          saved.id,
        ).n,
      });
      return { ok: true };
    });
  }
  patientDetail(id, actor) {
    permit(actor, [
      ...front,
      "doctor",
      "nurse",
      "cashier",
      "laboratory",
      "diagnostics",
    ]);
    const p = this.getPatient(id);
    const appointments = this.all(
      `SELECT a.*,u.name AS doctor_name FROM appointments a JOIN users u ON u.id=a.doctor_id WHERE a.patient_id=? ORDER BY a.start_at DESC`,
      p.id,
    );
    if (
      actor.role === "doctor" &&
      !appointments.some((a) => a.doctor_id === actor.id)
    )
      fail("forbidden", 403);
    if (
      ["laboratory", "diagnostics"].includes(actor.role) &&
      !this.get(
        "SELECT id FROM clinical_orders WHERE patient_id=? AND kind=? AND (assigned_to IS NULL OR assigned_to=?)",
        p.id,
        actor.role === "laboratory" ? "laboratory" : "diagnostic",
        actor.id,
      )
    )
      fail("forbidden", 403);
    const result = {
      patient: p,
      appointments,
      admissions: this.all(
        "SELECT a.*,b.name AS bed_name,b.ward FROM admissions a JOIN beds b ON b.id=a.bed_id WHERE a.patient_id=? ORDER BY a.id DESC",
        p.id,
      ),
    };
    if (["admin", "doctor", "nurse"].includes(actor.role))
      result.notes = this.all(
        "SELECT n.*,u.name AS doctor_name FROM notes n JOIN users u ON u.id=n.doctor_id WHERE n.patient_id=? ORDER BY n.updated_at DESC",
        p.id,
      );
    if (result.notes)
      result.notes = result.notes.map((n) => ({
        ...n,
        versions: this.all(
          "SELECT v.*,u.name author_name FROM note_versions v JOIN users u ON u.id=v.actor_id WHERE v.note_id=? ORDER BY v.id DESC",
          n.id,
        ).map((v) => ({ ...v, snapshot: JSON.parse(v.snapshot) })),
      }));
    if (["admin", "doctor", "nurse"].includes(actor.role)) {
      result.prescriptions = this.all(
        "SELECT r.*,u.name doctor_name FROM prescriptions r JOIN users u ON u.id=r.doctor_id WHERE r.patient_id=? ORDER BY r.id DESC",
        p.id,
      ).map((r) => ({ ...r, medicines: JSON.parse(r.medicines) }));
      result.vitals = this.all(
        "SELECT v.*,u.name author_name FROM vitals v JOIN users u ON u.id=v.actor_id WHERE v.patient_id=? ORDER BY v.id DESC LIMIT 50",
        p.id,
      );
    }
    const relevant = this.all(
      "SELECT id,kind,assigned_to FROM clinical_orders WHERE patient_id=? ORDER BY id DESC",
      p.id,
    ).filter(
      (o) =>
        !["laboratory", "diagnostics"].includes(actor.role) ||
        ((actor.role === "laboratory"
          ? o.kind === "laboratory"
          : o.kind === "diagnostic") &&
          (!o.assigned_to || o.assigned_to === actor.id)),
    );
    result.orders = relevant.map((o) => this.orderDetail(o.id, actor));
    if (["admin", "manager", "reception", "cashier"].includes(actor.role)) {
      result.account = this.account(p.id);
      result.charges = this.all(
        "SELECT c.*,v.charge_id AS voided,v.reason AS void_reason FROM charges c LEFT JOIN charge_voids v ON v.charge_id=c.id WHERE c.patient_id=? ORDER BY c.id DESC",
        p.id,
      );
      result.payments = this.all(
        "SELECT * FROM payments WHERE patient_id=? ORDER BY id DESC",
        p.id,
      );
    }
    return result;
  }
  createBed(data, actor) {
    permit(actor, ["admin"]);
    const id = this.run(
      "INSERT INTO beds(ward,name,daily_rate) VALUES(?,?,?)",
      text(data.ward, "ward"),
      text(data.name, "name"),
      money(data.daily_rate, true),
    );
    this.audit(actor, "bed.create", id);
    return this.get("SELECT * FROM beds WHERE id=?", id);
  }
  checkBed(id, start, end, excludeReservation = 0, excludeAdmission = 0) {
    const bed = this.get(
      "SELECT * FROM beds WHERE id=? AND active=1",
      Number(id),
    );
    if (!bed) fail("bed_not_found");
    if (
      this.get(
        "SELECT r.id FROM reservations r WHERE r.bed_id=? AND r.status='reserved' AND r.id!=? AND r.start_date<? AND r.end_date>?",
        bed.id,
        excludeReservation,
        end,
        start,
      )
    )
      fail("bed_busy", 409);
    if (
      this.get(
        "SELECT s.id FROM bed_segments s WHERE s.bed_id=? AND s.admission_id!=? AND s.start_date<? AND (s.end_date IS NULL OR s.end_date>?)",
        bed.id,
        excludeAdmission,
        end,
        start,
      )
    )
      fail("bed_busy", 409);
    return bed;
  }
  updateBed(data, actor) {
    permit(actor, ["admin"]);
    const before = this.get("SELECT * FROM beds WHERE id=?", Number(data.id));
    if (!before) fail("bed_not_found", 404);
    const rate = money(data.daily_rate, true),
      ward = text(data.ward, "ward"),
      name = text(data.name, "name");
    this.run(
      "UPDATE beds SET ward=?,name=?,daily_rate=? WHERE id=?",
      ward,
      name,
      rate,
      Number(data.id),
    );
    this.audit(actor, "bed.update", data.id, {
      before,
      after: this.get("SELECT * FROM beds WHERE id=?", Number(data.id)),
    });
    return this.get("SELECT * FROM beds WHERE id=?", Number(data.id));
  }
  reserveBed(data, actor) {
    permit(actor, wards);
    this.requirePatient(data.patient_id);
    const start = date(data.start_date),
      end = date(data.end_date);
    if (start >= end || start < this.today()) fail("invalid_range");
    return this.tx(() => {
      const b = this.checkBed(data.bed_id, start, end);
      const id = this.run(
        "INSERT INTO reservations(patient_id,bed_id,start_date,end_date,created_at) VALUES(?,?,?,?,?)",
        Number(data.patient_id),
        b.id,
        start,
        end,
        this.stamp(),
      );
      this.audit(actor, "reservation.create", id);
      return this.get("SELECT * FROM reservations WHERE id=?", id);
    });
  }
  cancelReservation(id, actor) {
    permit(actor, wards);
    const r = this.get(
      "SELECT * FROM reservations WHERE id=? AND status='reserved'",
      Number(id),
    );
    if (!r) fail("not_found", 404);
    this.run("UPDATE reservations SET status='cancelled' WHERE id=?", r.id);
    this.audit(actor, "reservation.cancel", r.id);
    return { ok: true };
  }
  validateDiet(value) {
    if (!["standard", "diabetic", "low_salt", "soft"].includes(value))
      fail("invalid_diet");
    return value;
  }
  admit(data, actor) {
    permit(actor, wards);
    const p = this.requirePatient(data.patient_id),
      start = date(data.start_date);
    if (start > this.today()) fail("future_admission");
    return this.tx(() => {
      if (
        this.get(
          "SELECT id FROM admissions WHERE patient_id=? AND status='active'",
          p.id,
        )
      )
        fail("patient_already_admitted", 409);
      const r = data.reservation_id
        ? this.get(
            "SELECT * FROM reservations WHERE id=? AND status='reserved'",
            Number(data.reservation_id),
          )
        : null;
      if (
        data.reservation_id &&
        (!r ||
          r.patient_id !== p.id ||
          r.bed_id !== Number(data.bed_id) ||
          start < r.start_date ||
          start >= r.end_date)
      )
        fail("invalid_reservation");
      const b = this.checkBed(
        data.bed_id,
        start,
        r?.end_date || addDay(this.today()),
        r?.id || 0,
      );
      const prescribedDiet = this.get(
        "SELECT diet FROM notes WHERE patient_id=? ORDER BY updated_at DESC,id DESC LIMIT 1",
        p.id,
      )?.diet;
      const id = this.run(
        "INSERT INTO admissions(patient_id,bed_id,reservation_id,start_date,diet) VALUES(?,?,?,?,?)",
        p.id,
        b.id,
        r?.id || null,
        start,
        this.validateDiet(data.diet || prescribedDiet || "standard"),
      );
      this.run(
        "INSERT INTO bed_segments(admission_id,bed_id,bed_name,daily_rate,start_date) VALUES(?,?,?,?,?)",
        id,
        b.id,
        b.name,
        b.daily_rate,
        start,
      );
      if (r)
        this.run("UPDATE reservations SET status='admitted' WHERE id=?", r.id);
      this.audit(actor, "admission.create", id);
      return this.get("SELECT * FROM admissions WHERE id=?", id);
    });
  }
  activeStay(id) {
    const a = this.get("SELECT * FROM admissions WHERE id=?", Number(id));
    if (!a) fail("not_found", 404);
    if (a.status !== "active") fail("already_discharged", 409);
    return a;
  }
  transfer(data, actor) {
    permit(actor, wards);
    return this.tx(() => {
      const a = this.activeStay(data.admission_id),
        on = date(data.date);
      const segment = this.get(
        "SELECT * FROM bed_segments WHERE admission_id=? AND end_date IS NULL",
        a.id,
      );
      if (
        on < segment.start_date ||
        on > this.today() ||
        a.bed_id === Number(data.bed_id)
      )
        fail("invalid_range");
      const b = this.checkBed(data.bed_id, on, addDay(this.today()), 0, a.id);
      this.run("UPDATE bed_segments SET end_date=? WHERE id=?", on, segment.id);
      this.run(
        "INSERT INTO bed_segments(admission_id,bed_id,bed_name,daily_rate,start_date) VALUES(?,?,?,?,?)",
        a.id,
        b.id,
        b.name,
        b.daily_rate,
        on,
      );
      this.run("UPDATE admissions SET bed_id=? WHERE id=?", b.id, a.id);
      this.audit(actor, "admission.transfer", a.id);
      return { ok: true };
    });
  }
  stayEstimate(id, end = this.today()) {
    const a = this.activeStay(id);
    date(end);
    const segments = this.all(
      "SELECT * FROM bed_segments WHERE admission_id=? ORDER BY id",
      a.id,
    );
    if (end < segments.at(-1).start_date || end > this.today())
      fail("invalid_range");
    let lines = segments.map((s) => ({
      segment_id: s.id,
      title: `${s.bed_name} · ${s.start_date} → ${s.end_date || end}`,
      days: days(s.start_date, s.end_date || end),
      daily_rate: s.daily_rate,
    }));
    if (!lines.some((l) => l.days > 0)) lines.at(-1).days = 1;
    lines = lines
      .filter((l) => l.days > 0)
      .map((l) => ({ ...l, amount: l.days * l.daily_rate }));
    return { lines, total: lines.reduce((sum, l) => sum + l.amount, 0) };
  }
  discharge(data, actor) {
    permit(actor, wards);
    if (data.allow_debt) permit(actor, ["admin", "manager"]);
    return this.tx(() => {
      const a = this.activeStay(data.admission_id),
        on = date(data.date),
        estimate = this.stayEstimate(a.id, on);
      for (const line of estimate.lines)
        if (line.amount > 0)
          this.insertCharge(
            {
              patient_id: a.patient_id,
              title: line.title,
              amount: line.amount,
              category: "ward",
              source_key: `bed-segment:${line.segment_id}`,
            },
            actor,
          );
      if (this.account(a.patient_id).debt > 0 && !data.allow_debt)
        fail("payment_required", 409);
      this.run(
        "UPDATE bed_segments SET end_date=? WHERE admission_id=? AND end_date IS NULL",
        on,
        a.id,
      );
      this.run(
        "UPDATE admissions SET status='discharged',end_date=? WHERE id=?",
        on,
        a.id,
      );
      this.audit(actor, "admission.discharge", a.id);
      return {
        ok: true,
        ...this.account(a.patient_id),
        ward_charge: estimate.total,
      };
    });
  }
  insertCharge(data, actor) {
    this.requirePatient(data.patient_id);
    const id = this.run(
      "INSERT INTO charges(patient_id,title,amount,category,source_key,created_at,actor_id) VALUES(?,?,?,?,?,?,?)",
      Number(data.patient_id),
      text(data.title, "title"),
      money(data.amount),
      data.category || "service",
      data.source_key || null,
      this.stamp(),
      actor.id,
    );
    this.audit(actor, "charge.create", id);
    return this.get("SELECT * FROM charges WHERE id=?", id);
  }
  addCharge(data, actor) {
    permit(actor, ["admin"]);
    return this.tx(() => this.insertCharge(data, actor));
  }
  insertVoid(id, reason, actor) {
    if (!this.get("SELECT id FROM charges WHERE id=?", Number(id)))
      fail("not_found", 404);
    if (
      this.get(
        "SELECT charge_id FROM charge_voids WHERE charge_id=?",
        Number(id),
      )
    )
      return;
    this.run(
      "INSERT INTO charge_voids VALUES(?,?,?,?)",
      Number(id),
      reason,
      actor.id,
      this.stamp(),
    );
    this.audit(actor, "charge.void", id, {
      reason,
      charge: this.get("SELECT * FROM charges WHERE id=?", Number(id)),
    });
  }
  voidCharge(data, actor) {
    permit(actor, ["admin"]);
    return this.tx(() => {
      this.insertVoid(data.id, text(data.reason, "reason", 1000), actor);
      return { ok: true };
    });
  }
  account(id) {
    this.requirePatient(id);
    const charges = this.get(
      "SELECT COALESCE(SUM(c.amount),0) AS n FROM charges c LEFT JOIN charge_voids v ON v.charge_id=c.id WHERE c.patient_id=? AND v.charge_id IS NULL",
      Number(id),
    ).n;
    const paid = this.get(
      "SELECT COALESCE(SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END),0) AS n FROM payments WHERE patient_id=?",
      Number(id),
    ).n;
    const balance = charges - paid;
    return {
      charges,
      paid,
      balance,
      debt: Math.max(0, balance),
      credit: Math.max(0, -balance),
    };
  }
  payment(data, actor) {
    permit(actor, finance);
    this.requirePatient(data.patient_id);
    const amount = money(data.amount),
      kind = data.kind || "payment";
    if (!["payment", "deposit", "refund"].includes(kind)) fail("invalid_kind");
    if (!["cash", "card", "transfer"].includes(data.method))
      fail("invalid_method");
    const key = text(data.request_id, "request_id", 100);
    return this.tx(() => {
      const prior = this.get("SELECT * FROM payments WHERE request_id=?", key);
      if (prior) {
        if (
          prior.patient_id !== Number(data.patient_id) ||
          prior.amount !== amount ||
          prior.kind !== kind ||
          prior.method !== data.method
        )
          fail("request_conflict", 409);
        return prior;
      }
      const shift = this.get(
        "SELECT id FROM cash_shifts WHERE actor_id=? AND status='open'",
        actor.id,
      );
      if (actor.role !== "admin" && !shift) fail("cash_shift_required", 409);
      if (actor.role === "cashier" && kind === "payment" && amount < this.account(data.patient_id).debt) fail("full_payment_required", 409);
      if (kind === "refund" && amount > this.account(data.patient_id).credit)
        fail("refund_exceeds_credit", 409);
      if (
        kind === "refund" &&
        data.method === "cash" &&
        shift &&
        amount > this.shiftDetail(shift.id, actor).expected_amount
      )
        fail("cash_insufficient", 409);
      if (kind === "refund" && actor.role !== "admin")
        this.consumeApproval(data, actor, "refund", {
          patient_id: Number(data.patient_id),
          amount,
          method: data.method,
        });
      const id = this.run(
        "INSERT INTO payments(patient_id,amount,kind,method,request_id,created_at,actor_id,shift_id) VALUES(?,?,?,?,?,?,?,?)",
        Number(data.patient_id),
        amount,
        kind,
        data.method,
        key,
        this.stamp(),
        actor.id,
        shift?.id || null,
      );
      this.attributePayment(id, data, actor);
      if (
        this.get("SELECT value FROM settings WHERE key='dihome_profile_v1'")
      ) {
        const snapshot = this.buildReceipt(id, false, data.visit_id);
        this.run(
          "INSERT INTO receipt_snapshots VALUES(?,?,?,?)",
          id,
          snapshot.number,
          JSON.stringify(snapshot),
          this.stamp(),
        );
      }
      if (data.approval_id)
        this.run(
          "UPDATE approval_requests SET execution_id=? WHERE id=?",
          id,
          Number(data.approval_id),
        );
      this.audit(actor, `payment.${kind}`, id, {
        patient_id: Number(data.patient_id),
        amount,
        method: data.method,
        shift_id: shift?.id || null,
        approval_id: data.approval_id || null,
      });
      return this.get("SELECT * FROM payments WHERE id=?", id);
    });
  }
  createStockItem(data, actor) {
    permit(actor, ["admin", "manager", "kitchen"]);
    if (actor.role === "kitchen" && data.category !== "food")
      fail("forbidden", 403);
    if (
      !["kg", "litre", "piece"].includes(data.unit) ||
      !["food", "medicine", "supplies"].includes(data.category)
    )
      fail("invalid_category");
    const minimum = data.minimum ? qty(data.minimum) : 0;
    const id = this.run(
      "INSERT INTO stock_items(name,unit,category,minimum) VALUES(?,?,?,?)",
      text(data.name, "name"),
      data.unit,
      data.category,
      minimum,
    );
    this.audit(actor, "stock.create", id);
    return this.get("SELECT * FROM stock_items WHERE id=?", id);
  }
  stockItem(id) {
    const row = this.get("SELECT * FROM stock_items WHERE id=?", Number(id));
    if (!row) fail("item_not_found", 404);
    return row;
  }
  receiveStock(data, actor) {
    permit(actor, ["admin", "manager", "kitchen"]);
    const quantity = qty(data.quantity),
      cost = money(data.unit_cost);
    return this.tx(() => {
      const item = this.stockItem(data.item_id);
      if (actor.role === "kitchen" && item.category !== "food")
        fail("forbidden", 403);
      const unitCost = Math.round(
        (item.quantity * item.unit_cost + quantity * cost) /
          (item.quantity + quantity),
      );
      this.run(
        "UPDATE stock_items SET quantity=quantity+?,unit_cost=? WHERE id=?",
        quantity,
        unitCost,
        item.id,
      );
      const id = this.run(
        "INSERT INTO stock_moves(item_id,quantity,unit_cost,reason,created_at,actor_id) VALUES(?,?,?,?,?,?)",
        item.id,
        quantity,
        cost,
        data.supplier
          ? "Purchase: " + String(data.supplier).slice(0, 150)
          : "Purchase",
        this.stamp(),
        actor.id,
      );
      this.insertExpense(
        {
          category: "stock_purchase",
          title: item.name,
          amount: Math.round((quantity * cost) / 1000),
          date: this.today(),
        },
        actor,
      );
      this.audit(actor, "stock.receive", id);
      return { id };
    });
  }
  issueStock(data, actor) {
    permit(actor, stock);
    const quantity = qty(data.quantity);
    return this.tx(() => {
      const item = this.stockItem(data.item_id);
      if (quantity > item.quantity) fail("insufficient_stock", 409);
      if (actor.role === "kitchen" && item.category !== "food")
        fail("forbidden", 403);
      if (data.patient_id) {
        this.requirePatient(data.patient_id);
        permit(actor, ["admin", "manager", "nurse"]);
      }
      this.run(
        "UPDATE stock_items SET quantity=quantity-? WHERE id=?",
        quantity,
        item.id,
      );
      const id = this.run(
        "INSERT INTO stock_moves(item_id,quantity,unit_cost,reason,patient_id,created_at,actor_id) VALUES(?,?,?,?,?,?,?)",
        item.id,
        -quantity,
        item.unit_cost,
        text(data.reason || "Consumption", "reason"),
        data.patient_id ? Number(data.patient_id) : null,
        this.stamp(),
        actor.id,
      );
      if (data.patient_id && Number(data.sale_price) > 0)
        this.insertCharge(
          {
            patient_id: data.patient_id,
            title: `${item.name} × ${quantity / 1000}`,
            amount: Math.round((quantity * money(data.sale_price)) / 1000),
            category: "medicine",
            source_key: `stock-move:${id}`,
          },
          actor,
        );
      this.audit(actor, "stock.issue", id);
      return { id };
    });
  }
  createRecipe(data, actor) {
    permit(actor, ["admin", "manager", "kitchen"]);
    const name = text(data.name, "name"),
      diet = this.validateDiet(data.diet || "standard");
    if (
      !Array.isArray(data.ingredients) ||
      !data.ingredients.length ||
      data.ingredients.length > 50
    )
      fail("ingredients_required");
    const items = data.ingredients.map((i) => ({
      item: this.stockItem(i.item_id),
      quantity: qty(i.quantity),
    }));
    if (
      items.some((i) => i.item.category !== "food") ||
      new Set(items.map((i) => i.item.id)).size !== items.length
    )
      fail("invalid_ingredients");
    return this.tx(() => {
      const id = this.run(
        "INSERT INTO recipes(name,diet) VALUES(?,?)",
        name,
        diet,
      );
      for (const i of items)
        this.run(
          "INSERT INTO recipe_items VALUES(?,?,?)",
          id,
          i.item.id,
          i.quantity,
        );
      this.audit(actor, "recipe.create", id);
      return this.get("SELECT * FROM recipes WHERE id=?", id);
    });
  }
  cook(data, actor) {
    permit(actor, ["admin", "manager", "kitchen"]);
    const portions = Number(data.portions);
    if (!Number.isInteger(portions) || portions < 1 || portions > 10000)
      fail("invalid_quantity");
    const key = text(data.request_id, "request_id", 100);
    return this.tx(() => {
      const prior = this.get(
        "SELECT * FROM productions WHERE request_id=?",
        key,
      );
      if (prior) {
        if (
          prior.recipe_id !== Number(data.recipe_id) ||
          prior.portions !== portions
        )
          fail("request_conflict", 409);
        return prior;
      }
      const recipe = this.get(
        "SELECT * FROM recipes WHERE id=?",
        Number(data.recipe_id),
      );
      if (!recipe) fail("recipe_not_found");
      const ingredients = this.all(
        "SELECT ri.*,s.quantity AS available,s.unit_cost FROM recipe_items ri JOIN stock_items s ON s.id=ri.item_id WHERE recipe_id=?",
        recipe.id,
      );
      if (!ingredients.length) fail("ingredients_required");
      if (ingredients.some((i) => i.quantity * portions > i.available))
        fail("insufficient_stock", 409);
      let cost = 0;
      for (const i of ingredients) {
        const quantity = i.quantity * portions;
        cost += Math.round((quantity * i.unit_cost) / 1000);
        this.run(
          "UPDATE stock_items SET quantity=quantity-? WHERE id=?",
          quantity,
          i.item_id,
        );
        this.run(
          "INSERT INTO stock_moves(item_id,quantity,unit_cost,reason,created_at,actor_id) VALUES(?,?,?,?,?,?)",
          i.item_id,
          -quantity,
          i.unit_cost,
          recipe.name + " × " + portions,
          this.stamp(),
          actor.id,
        );
      }
      const id = this.run(
        "INSERT INTO productions(recipe_id,portions,cost,unit_cost,request_id,created_at,actor_id) VALUES(?,?,?,?,?,?,?)",
        recipe.id,
        portions,
        cost,
        Math.round(cost / portions),
        key,
        this.stamp(),
        actor.id,
      );
      this.audit(actor, "kitchen.cook", id);
      return this.get("SELECT * FROM productions WHERE id=?", id);
    });
  }
  insertExpense(data, actor) {
    const method = data.method || "transfer";
    if (!["cash", "card", "transfer"].includes(method)) fail("invalid_method");
    const shift = this.get(
      "SELECT id FROM cash_shifts WHERE actor_id=? AND status='open'",
      actor.id,
    );
    if (actor.role !== "admin" && method === "cash" && !shift)
      fail("cash_shift_required", 409);
    if (
      method === "cash" &&
      shift &&
      money(data.amount) > this.shiftDetail(shift.id, actor).expected_amount
    )
      fail("cash_insufficient", 409);
    const id = this.run(
      "INSERT INTO expenses(category,title,amount,date,created_at,actor_id,method,shift_id) VALUES(?,?,?,?,?,?,?,?)",
      text(data.category, "category"),
      text(data.title, "title"),
      money(data.amount),
      date(data.date || this.today()),
      this.stamp(),
      actor.id,
      method,
      shift?.id || null,
    );
    this.audit(actor, "expense.create", id, {
      title: data.title,
      amount: Number(data.amount),
      method,
      shift_id: shift?.id || null,
      approval_id: data.approval_id || null,
    });
    return this.get("SELECT * FROM expenses WHERE id=?", id);
  }
  addExpense(data, actor) {
    permit(actor, finance);
    return this.tx(() => {
      if (actor.role !== "admin")
        this.consumeApproval(data, actor, "expense", {
          title: String(data.title || "").trim(),
          category: data.category,
          amount: money(data.amount),
          method: data.method || "transfer",
          date: date(data.date || this.today()),
        });
      const expense = this.insertExpense(data, actor);
      if (data.approval_id)
        this.run(
          "UPDATE approval_requests SET execution_id=? WHERE id=?",
          expense.id,
          Number(data.approval_id),
        );
      return expense;
    });
  }
  requestApproval(data, actor) {
    permit(actor, ["cashier", "manager"]);
    const key = text(data.request_id, "request_id", 100),
      reason = text(data.reason, "reason", 1000),
      p = data.payload || {};
    let payload;
    if (data.type === "refund") {
      this.requirePatient(p.patient_id);
      const amount = money(p.amount);
      if (amount > this.account(p.patient_id).credit)
        fail("refund_exceeds_credit", 409);
      if (!["cash", "card", "transfer"].includes(p.method))
        fail("invalid_method");
      payload = { patient_id: Number(p.patient_id), amount, method: p.method };
    } else if (data.type === "expense") {
      if (!["cash", "card", "transfer"].includes(p.method))
        fail("invalid_method");
      payload = {
        title: text(p.title, "title"),
        category: text(p.category, "category"),
        amount: money(p.amount),
        method: p.method,
        date: date(p.date || this.today()),
      };
    } else fail("invalid_kind");
    return this.tx(() => {
      const prior = this.get(
        "SELECT * FROM approval_requests WHERE request_id=?",
        key,
      );
      if (prior) {
        if (
          prior.requested_by !== actor.id ||
          prior.type !== data.type ||
          prior.payload !== JSON.stringify(payload) ||
          prior.reason !== reason
        )
          fail("request_conflict", 409);
        return prior;
      }
      const id = this.run(
        "INSERT INTO approval_requests(type,payload,request_id,requested_by,reason,created_at) VALUES(?,?,?,?,?,?)",
        data.type,
        JSON.stringify(payload),
        key,
        actor.id,
        reason,
        this.stamp(),
      );
      this.audit(actor, "approval.request", id, {
        type: data.type,
        payload,
        reason,
      });
      return this.get("SELECT * FROM approval_requests WHERE id=?", id);
    });
  }
  reviewApproval(data, actor) {
    permit(actor, ["admin"]);
    return this.tx(() => {
      const r = this.get(
        "SELECT * FROM approval_requests WHERE id=?",
        Number(data.id),
      );
      if (!r) fail("not_found", 404);
      if (r.status !== "pending") fail("approval_reviewed", 409);
      if (r.requested_by === actor.id) fail("self_approval", 403);
      if (!["approved", "rejected"].includes(data.decision))
        fail("invalid_status");
      const note = String(data.note || "")
        .trim()
        .slice(0, 1000);
      if (data.decision === "rejected" && !note) fail("reason_required");
      this.run(
        "UPDATE approval_requests SET status=?,reviewed_by=?,reviewed_at=?,review_note=? WHERE id=?",
        data.decision,
        actor.id,
        this.stamp(),
        note,
        r.id,
      );
      this.audit(actor, "approval." + data.decision, r.id, {
        requested_by: r.requested_by,
        type: r.type,
        payload: JSON.parse(r.payload),
        note,
      });
      return { ok: true };
    });
  }
  consumeApproval(data, actor, type, payload) {
    const r = this.get(
      "SELECT * FROM approval_requests WHERE id=?",
      Number(data.approval_id) || 0,
    );
    if (
      !r ||
      r.status !== "approved" ||
      r.requested_by !== actor.id ||
      r.type !== type
    )
      fail("approval_required", 403);
    if (r.payload !== JSON.stringify(payload)) fail("approval_mismatch", 409);
    this.run(
      "UPDATE approval_requests SET status='executed',executed_at=? WHERE id=?",
      this.stamp(),
      r.id,
    );
  }
  executeApproval(id, actor) {
    permit(actor, ["cashier", "manager"]);
    const r = this.get(
      "SELECT * FROM approval_requests WHERE id=?",
      Number(id),
    );
    if (!r || r.requested_by !== actor.id) fail("forbidden", 403);
    if (r.status === "executed")
      return this.get(
        "SELECT * FROM " +
          (r.type === "refund" ? "payments" : "expenses") +
          " WHERE id=?",
        r.execution_id,
      );
    if (r.status !== "approved") fail("approval_required", 403);
    const p = { ...JSON.parse(r.payload), approval_id: r.id };
    return r.type === "refund"
      ? this.payment(
          { ...p, kind: "refund", request_id: "approved-refund:" + r.id },
          actor,
        )
      : this.addExpense(p, actor);
  }

  report(from, to) {
    date(from);
    date(to);
    if (from > to) fail("invalid_range");
    const start = from + "T00:00:00+05:00",
      end = addDay(to) + "T00:00:00+05:00";
    const isoStart = new Date(start).toISOString(),
      isoEnd = new Date(end).toISOString();
    const paymentTotals = this.get(
      "SELECT COALESCE(SUM(CASE WHEN kind!='refund' THEN amount ELSE 0 END),0) received,COALESCE(SUM(CASE WHEN kind='refund' THEN amount ELSE 0 END),0) refunded FROM payments WHERE created_at>=? AND created_at<?",
      isoStart,
      isoEnd,
    );
    const billed = this.get(
      "SELECT COALESCE(SUM(c.amount),0) n FROM charges c WHERE c.created_at>=? AND c.created_at<? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=c.id)",
      isoStart,
      isoEnd,
    ).n;
    const expenses = this.get(
      "SELECT COALESCE(SUM(amount),0) n FROM expenses WHERE date>=? AND date<=?",
      from,
      to,
    ).n;
    const accounts = this.all("SELECT id FROM patients").map((p) =>
      this.account(p.id),
    );
    return {
      ...paymentTotals,
      billed,
      expenses,
      cash_flow: paymentTotals.received - paymentTotals.refunded - expenses,
      patient_debt: accounts.reduce((s, a) => s + a.debt, 0),
      patient_credit: accounts.reduce((s, a) => s + a.credit, 0),
      by_method: this.all(
        "SELECT method,SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END) amount FROM payments WHERE created_at>=? AND created_at<? GROUP BY method",
        isoStart,
        isoEnd,
      ),
      expense_categories: this.all(
        "SELECT category,SUM(amount) amount FROM expenses WHERE date>=? AND date<=? GROUP BY category ORDER BY amount DESC",
        from,
        to,
      ),
      daily: this.all(
        "SELECT date(datetime(created_at,'+5 hours')) day,SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END) amount FROM payments WHERE created_at>=? AND created_at<? GROUP BY day ORDER BY day",
        isoStart,
        isoEnd,
      ),
    };
  }
  backup(file, actor) {
    permit(actor, ["admin"]);
    mkdirSync(dirname(file), { recursive: true });
    this.db.prepare("VACUUM INTO ?").run(file);
    this.audit(actor, "backup.create", "database");
    return { file };
  }
  buildReceipt(id, reconstructed = false, visitId = null) {
    const payment = this.get(
      "SELECT p.*,u.name cashier_name FROM payments p JOIN users u ON u.id=p.actor_id WHERE p.id=?",
      Number(id),
    );
    if (!payment) fail("not_found", 404);
    const patient = this.getPatient(payment.patient_id);
    const clinic = Object.fromEntries(
      this.all(
        "SELECT key,value FROM settings WHERE key IN ('clinic_name','brand_name','phone','address','currency')",
      ).map((r) => [r.key, r.value]),
    );
    return {
      version: 2,
      ...receiptDetails(this, payment, visitId),
      number: `DH-${payment.created_at.slice(0, 4)}-${String(payment.id).padStart(6, "0")}`,
      clinic,
      patient: {
        id: patient.id,
        name: patient.name,
        chart_number: patient.chart_number,
      },
      payment,
      account: this.account(patient.id),
      charges: this.all(
        "SELECT c.id,c.title,c.amount,c.category FROM charges c LEFT JOIN charge_voids v ON v.charge_id=c.id WHERE c.patient_id=? AND v.charge_id IS NULL ORDER BY c.id",
        patient.id,
      ),
      reconstructed,
      issued_at: this.stamp(),
    };
  }
  receipt(id, actor) {
    permit(actor, finance);
    const row = this.get(
      "SELECT snapshot FROM receipt_snapshots WHERE payment_id=?",
      Number(id),
    );
    return row ? JSON.parse(row.snapshot) : this.buildReceipt(id, true);
  }
  openShift(data, actor) {
    permit(actor, finance);
    return this.tx(() => {
      if (
        this.get(
          "SELECT id FROM cash_shifts WHERE actor_id=? AND status='open'",
          actor.id,
        )
      )
        fail("shift_already_open", 409);
      const id = this.run(
        "INSERT INTO cash_shifts(actor_id,opening_amount,opened_at) VALUES(?,?,?)",
        actor.id,
        money(data.opening_amount, true),
        this.stamp(),
      );
      this.audit(actor, "shift.open", id);
      return this.shiftDetail(id, actor);
    });
  }
  shiftDetail(id, actor) {
    permit(actor, finance);
    const shift = this.get(
      "SELECT s.*,u.name cashier_name FROM cash_shifts s JOIN users u ON u.id=s.actor_id WHERE s.id=?",
      Number(id),
    );
    if (!shift) fail("not_found", 404);
    if (actor.role === "cashier" && shift.actor_id !== actor.id)
      fail("forbidden", 403);
    const paid = this.get(
      "SELECT COALESCE(SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END),0) amount FROM payments WHERE shift_id=? AND method='cash'",
      shift.id,
    ).amount;
    const spent = this.get(
      "SELECT COALESCE(SUM(amount),0) amount FROM expenses WHERE shift_id=? AND method='cash'",
      shift.id,
    ).amount;
    return {
      ...shift,
      expected_amount:
        shift.status === "closed"
          ? shift.expected_amount
          : shift.opening_amount + paid - spent,
      cash_payments: paid,
      cash_expenses: spent,
      methods: this.all(
        "SELECT method,SUM(CASE WHEN kind='refund' THEN -amount ELSE amount END) amount FROM payments WHERE shift_id=? GROUP BY method",
        shift.id,
      ),
    };
  }
  closeShift(data, actor) {
    permit(actor, finance);
    return this.tx(() => {
      const s = this.shiftDetail(data.id, actor);
      if (s.status !== "open") fail("shift_closed", 409);
      const counted = money(data.counted_amount, true),
        difference = counted - s.expected_amount;
      if (difference && !String(data.note || "").trim())
        fail("shift_note_required");
      this.run(
        "UPDATE cash_shifts SET status='closed',closed_at=?,counted_amount=?,expected_amount=?,difference=?,note=? WHERE id=?",
        this.stamp(),
        counted,
        s.expected_amount,
        difference,
        String(data.note || "").slice(0, 1000),
        s.id,
      );
      this.audit(actor, "shift.close", s.id);
      return this.shiftDetail(s.id, actor);
    });
  }
  clinicalPatient(id, actor) {
    const p = this.requirePatient(id);
    if (
      actor.role === "doctor" &&
      !this.get(
        "SELECT id FROM appointments WHERE patient_id=? AND doctor_id=?",
        p.id,
        actor.id,
      )
    )
      fail("forbidden", 403);
    return p;
  }
  createOrder(data, actor, pricing = null) {
    permit(actor, [...front, "doctor", "nurse"]);
    const p = this.clinicalPatient(data.patient_id, actor),
      key = text(data.request_id, "request_id", 100);
    const s = this.get(
      "SELECT * FROM services WHERE id=? AND active=1 AND kind IN ('laboratory','diagnostic')",
      Number(data.service_id),
    );
    if (!s) fail("invalid_order_service");
    const assigned = data.assigned_to
      ? this.get(
          "SELECT * FROM users WHERE id=? AND active=1",
          Number(data.assigned_to),
        )
      : null;
    if (
      data.assigned_to &&
      (!assigned ||
        assigned.role !==
          (s.kind === "laboratory" ? "laboratory" : "diagnostics"))
    )
      fail("invalid_assignee");
    return this.tx(() => {
      const prior = this.get(
        "SELECT * FROM clinical_orders WHERE request_id=?",
        key,
      );
      if (prior) {
        if (prior.patient_id !== p.id || prior.service_id !== s.id)
          fail("request_conflict", 409);
        return prior;
      }
      const id = this.run(
        "INSERT INTO clinical_orders(number,patient_id,service_id,kind,notes,ordered_by,assigned_to,request_id,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
        randomUUID(),
        p.id,
        s.id,
        s.kind,
        String(data.notes || "").slice(0, 4000),
        actor.id,
        assigned?.id || null,
        key,
        this.stamp(),
      );
      this.run(
        "UPDATE clinical_orders SET number=? WHERE id=?",
        `DH-${s.kind === "laboratory" ? "LAB" : "UZ"}-${String(id).padStart(6, "0")}`,
        id,
      );
      const price =
        pricing?.unit_price ??
        (actor.role === "doctor"
          ? this.resolveDoctorService(actor.id, s.id).price
          : s.price);
      if (price > 0) {
        const charge = this.insertCharge(
          {
            patient_id: p.id,
            title: s.name,
            amount: price,
            category: s.kind,
            source_key: `order:${id}`,
          },
          actor,
        );
        if (pricing?.doctor_id || actor.role === "doctor")
          this.attributeCharge(charge.id, pricing?.doctor_id || actor.id);
      }
      this.audit(actor, "order.create", id);
      return this.get("SELECT * FROM clinical_orders WHERE id=?", id);
    });
  }
  orderAccess(order, actor, write = false) {
    permit(
      actor,
      write
        ? ["admin", "laboratory", "diagnostics"]
        : [
            "admin",
            "manager",
            "reception",
            "doctor",
            "nurse",
            "cashier",
            "laboratory",
            "diagnostics",
          ],
    );
    if (["laboratory", "diagnostics"].includes(actor.role)) {
      if (
        (actor.role === "laboratory" && order.kind !== "laboratory") ||
        (actor.role === "diagnostics" && order.kind !== "diagnostic") ||
        (order.assigned_to && order.assigned_to !== actor.id)
      )
        fail("forbidden", 403);
    }
    if (actor.role === "doctor") this.clinicalPatient(order.patient_id, actor);
  }
  orderDetail(id, actor) {
    const order = this.get(
      "SELECT o.*,p.name patient_name,p.chart_number,p.birth_date,s.name service_name,u.name ordered_by_name FROM clinical_orders o JOIN patients p ON p.id=o.patient_id JOIN services s ON s.id=o.service_id JOIN users u ON u.id=o.ordered_by WHERE o.id=?",
      Number(id),
    );
    if (!order) fail("not_found", 404);
    this.orderAccess(order, actor);
    if (
      !["admin", "doctor", "nurse", "laboratory", "diagnostics"].includes(
        actor.role,
      )
    )
      delete order.notes;
    if (
      ["admin", "doctor", "nurse", "laboratory", "diagnostics"].includes(
        actor.role,
      )
    ) {
      order.versions = this.all(
        "SELECT r.*,u.name author_name FROM order_results r JOIN users u ON u.id=r.actor_id WHERE r.order_id=? ORDER BY r.version DESC",
        order.id,
      ).map((r) => ({ ...r, measurements: JSON.parse(r.measurements) }));
      order.result = order.versions[0] || null;
    }
    return order;
  }
  orderStatus(data, actor) {
    const order = this.get(
      "SELECT * FROM clinical_orders WHERE id=?",
      Number(data.id),
    );
    if (!order) fail("not_found", 404);
    this.orderAccess(order, actor, true);
    if (
      !["sampled", "in_progress"].includes(data.status) ||
      ["completed", "cancelled"].includes(order.status)
    )
      fail("invalid_status");
    if (data.status === "sampled" && order.kind !== "laboratory")
      fail("invalid_status");
    this.run(
      "UPDATE clinical_orders SET status=? WHERE id=?",
      data.status,
      order.id,
    );
    this.audit(actor, "order.status", order.id);
    return { ok: true };
  }
  saveResult(data, actor) {
    const order = this.get(
      "SELECT * FROM clinical_orders WHERE id=?",
      Number(data.order_id),
    );
    if (!order) fail("not_found", 404);
    this.orderAccess(order, actor, true);
    if (order.status === "cancelled") fail("invalid_status");
    const summary = text(data.summary, "result", 20000),
      measurements = data.measurements || [];
    if (!Array.isArray(measurements) || measurements.length > 60)
      fail("invalid_measurements");
    const rows = measurements.map((m) => ({
      name: text(m.name, "name", 150),
      value: String(m.value ?? "").slice(0, 300),
      unit: String(m.unit || "").slice(0, 100),
      reference: String(m.reference || "").slice(0, 300),
    }));
    return this.tx(() => {
      const last =
        this.get(
          "SELECT MAX(version) version FROM order_results WHERE order_id=?",
          order.id,
        ).version || 0;
      if (last && !String(data.amendment_reason || "").trim())
        fail("amendment_reason_required");
      const id = this.run(
        "INSERT INTO order_results(order_id,version,summary,measurements,amendment_reason,actor_id,created_at) VALUES(?,?,?,?,?,?,?)",
        order.id,
        last + 1,
        summary,
        JSON.stringify(rows),
        String(data.amendment_reason || "").slice(0, 1000),
        actor.id,
        this.stamp(),
      );
      this.run(
        "UPDATE clinical_orders SET status='completed' WHERE id=?",
        order.id,
      );
      this.audit(actor, last ? "result.amend" : "result.publish", id);
      return { id, version: last + 1 };
    });
  }
  prescribe(data, actor) {
    permit(actor, ["admin", "doctor"]);
    const a = this.get(
      "SELECT * FROM appointments WHERE id=?",
      Number(data.appointment_id),
    );
    if (!a) fail("not_found", 404);
    if (actor.role === "doctor" && a.doctor_id !== actor.id)
      fail("forbidden", 403);
    if (
      !Array.isArray(data.medicines) ||
      !data.medicines.length ||
      data.medicines.length > 30
    )
      fail("medicines_required");
    const medicines = data.medicines.map((m) => ({
      name: text(m.name, "medicine", 250),
      dose: String(m.dose || "").slice(0, 500),
      frequency: String(m.frequency || "").slice(0, 500),
      duration: String(m.duration || "").slice(0, 500),
    }));
    const id = this.run(
      "INSERT INTO prescriptions(patient_id,appointment_id,doctor_id,medicines,instructions,created_at) VALUES(?,?,?,?,?,?)",
      a.patient_id,
      a.id,
      a.doctor_id,
      JSON.stringify(medicines),
      String(data.instructions || "").slice(0, 5000),
      this.stamp(),
    );
    this.audit(actor, "prescription.create", id);
    return {
      ...this.get("SELECT * FROM prescriptions WHERE id=?", id),
      medicines,
    };
  }
  recordVitals(data, actor) {
    permit(actor, ["admin", "doctor", "nurse"]);
    const p = this.clinicalPatient(data.patient_id, actor),
      values = {};
    for (const key of [
      "systolic",
      "diastolic",
      "pulse",
      "temperature",
      "spo2",
      "weight",
    ]) {
      const value = data[key];
      values[key] =
        value === undefined || value === "" || value === null
          ? null
          : Number(value);
      if (
        values[key] !== null &&
        (!Number.isFinite(values[key]) ||
          values[key] <= 0 ||
          values[key] > 1000 ||
          (key === "spo2" && values[key] > 100))
      )
        fail("invalid_vitals");
    }
    if (Object.values(values).every((v) => v === null)) fail("invalid_vitals");
    const id = this.run(
      "INSERT INTO vitals(patient_id,systolic,diastolic,pulse,temperature,spo2,weight,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
      p.id,
      ...Object.values(values),
      actor.id,
      this.stamp(),
    );
    this.audit(actor, "vitals.create", id);
    return this.get("SELECT * FROM vitals WHERE id=?", id);
  }
  seed() {
    const actor = { id: 1, name: "Demo setup", role: "admin" },
      today = this.today();
    this.run(
      "INSERT INTO services(name,price) VALUES('LOR konsultatsiyasi',150000),('Terapevt konsultatsiyasi',120000),('Umumiy qon tahlili',60000),('UZI tekshiruvi',100000),('Muolaja',50000)",
    );
    for (const [ward, name, rate] of [
      ["Standart", "101-A", 200000],
      ["Standart", "101-B", 200000],
      ["Standart", "102-A", 200000],
      ["Standart", "102-B", 200000],
      ["Komfort", "201-A", 300000],
      ["Komfort", "201-B", 300000],
      ["VIP", "301-A", 450000],
      ["VIP", "302-A", 450000],
    ])
      this.createBed({ ward, name, daily_rate: rate }, actor);
    const names = [
      "DEMO · Azizbek Karimov",
      "DEMO · Malika Sobirova",
      "DEMO · Jasur Qodirov",
      "DEMO · Nilufar Saidova",
      "DEMO · Behzod Ergashev",
      "DEMO · Shahnoza O‘ktamova",
    ];
    const patients = names.map((name, i) =>
      this.createPatient(
        {
          name,
          phone: "+998 90 000 00 " + String(i + 1).padStart(2, "0"),
          birth_date: `${1988 + i}-05-12`,
          sex: i % 2 ? "female" : "male",
          address: "Toshkent · Namunaviy manzil",
        },
        actor,
      ),
    );
    for (const [i, time] of [
      "09:00",
      "09:30",
      "10:00",
      "10:30",
      "11:00",
      "14:00",
    ].entries())
      this.createAppointment(
        {
          patient_id: patients[i].id,
          doctor_id: i % 2 ? 8 : 3,
          start_at: today + "T" + time,
          duration_minutes: 30,
          service_id: i % 2 ? 2 : 1,
        },
        actor,
      );
    this.saveNote(
      {
        appointment_id: 1,
        complaint: "DEMO: bemor kartasi namunasi.",
        diagnosis: "Namuna — haqiqiy tashxis emas",
        treatment: "Faqat tizimni sinash uchun.",
        diet: "low_salt",
      },
      { id: 3, name: "Dr. Aziz Rahimov", role: "doctor" },
    );
    const yesterday = new Date(Date.parse(today) - 86400000)
      .toISOString()
      .slice(0, 10);
    this.admit(
      {
        patient_id: patients[0].id,
        bed_id: 1,
        start_date: yesterday,
        diet: "low_salt",
      },
      actor,
    );
    this.admit(
      {
        patient_id: patients[1].id,
        bed_id: 5,
        start_date: today,
        diet: "diabetic",
      },
      actor,
    );
    this.reserveBed(
      {
        patient_id: patients[2].id,
        bed_id: 7,
        start_date: addDay(today),
        end_date: addDay(addDay(addDay(today))),
      },
      actor,
    );
    this.payment(
      {
        patient_id: patients[0].id,
        amount: 700000,
        kind: "deposit",
        method: "cash",
        request_id: "seed-pay-1",
      },
      actor,
    );
    this.payment(
      {
        patient_id: patients[1].id,
        amount: 500000,
        kind: "deposit",
        method: "card",
        request_id: "seed-pay-2",
      },
      actor,
    );
    this.payment(
      {
        patient_id: patients[2].id,
        amount: 150000,
        method: "cash",
        request_id: "seed-pay-3",
      },
      actor,
    );
    const items = [
      ["Guruch", "kg", "food", 10, 15000, 3],
      ["Sabzi", "kg", "food", 12, 5000, 3],
      ["Go‘sht", "kg", "food", 5, 100000, 2],
      ["Yog‘", "litre", "food", 8, 20000, 2],
      ["DEMO dori", "piece", "medicine", 50, 3000, 10],
      ["Tibbiy qo‘lqop", "piece", "supplies", 8, 1500, 20],
    ];
    for (const [name, unit, category, quantity, unit_cost, minimum] of items) {
      const item = this.createStockItem(
        { name, unit, category, minimum },
        actor,
      );
      this.receiveStock(
        { item_id: item.id, quantity, unit_cost, supplier: "Demo ta’minotchi" },
        actor,
      );
    }
    this.createRecipe(
      {
        name: "Sabzavotli guruch",
        diet: "standard",
        ingredients: [
          { item_id: 1, quantity: 0.1 },
          { item_id: 2, quantity: 0.08 },
          { item_id: 4, quantity: 0.015 },
        ],
      },
      actor,
    );
    this.createRecipe(
      {
        name: "Go‘shtli sho‘rva",
        diet: "low_salt",
        ingredients: [
          { item_id: 3, quantity: 0.08 },
          { item_id: 2, quantity: 0.06 },
        ],
      },
      actor,
    );
    this.addExpense(
      {
        category: "utilities",
        title: "DEMO · Elektr va suv",
        amount: 120000,
        date: today,
      },
      actor,
    );
    this.run("INSERT INTO settings VALUES('demo_seeded','1')");
  }
}
