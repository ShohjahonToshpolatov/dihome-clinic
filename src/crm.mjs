import { fail, permit } from "./errors.mjs";
const finance = ["admin", "manager", "cashier"],
  front = ["admin", "manager", "reception", "cashier"];
const integer = (v, min = 0, max = 1e12) => {
  const n = Number(v);
  if (!Number.isSafeInteger(n) || n < min || n > max) fail("invalid_amount");
  return n;
};
const text = (v, max = 2000) => {
  const s = String(v ?? "").trim();
  if (s.length > max) fail("text_too_long");
  return s;
};
const day = (v) => {
  if (
    typeof v !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
    !Number.isFinite(Date.parse(v)) ||
    new Date(v).toISOString().slice(0, 10) !== v
  )
    fail("invalid_date");
  return v;
};
const bounds = (from, to) => [
  new Date(from + "T00:00:00+05:00").toISOString(),
  new Date(Date.parse(to + "T00:00:00+05:00") + 86400000).toISOString(),
];
export function extendCrmSchema(c) {
  c.db.exec(`
 CREATE TABLE IF NOT EXISTS doctor_tariff_profiles(doctor_id INTEGER PRIMARY KEY REFERENCES users(id),updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS doctor_services(doctor_id INTEGER NOT NULL REFERENCES users(id),service_id INTEGER NOT NULL REFERENCES services(id),price INTEGER NOT NULL CHECK(price>=0),enabled INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL,PRIMARY KEY(doctor_id,service_id));
 CREATE TABLE IF NOT EXISTS crm_visits(id INTEGER PRIMARY KEY,number TEXT UNIQUE NOT NULL,appointment_id INTEGER UNIQUE NOT NULL REFERENCES appointments(id),patient_id INTEGER NOT NULL REFERENCES patients(id),doctor_id INTEGER NOT NULL REFERENCES users(id),visit_at TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'completed',notes TEXT NOT NULL DEFAULT '',total INTEGER NOT NULL,request_id TEXT UNIQUE NOT NULL,request_payload TEXT NOT NULL,created_by INTEGER NOT NULL REFERENCES users(id),created_at TEXT NOT NULL,void_reason TEXT NOT NULL DEFAULT '',voided_at TEXT);
 CREATE TABLE IF NOT EXISTS crm_visit_items(id INTEGER PRIMARY KEY,visit_id INTEGER NOT NULL REFERENCES crm_visits(id),service_id INTEGER NOT NULL REFERENCES services(id),service_name TEXT NOT NULL,quantity INTEGER NOT NULL,unit_price INTEGER NOT NULL,amount INTEGER NOT NULL,charge_id INTEGER REFERENCES charges(id),order_id INTEGER REFERENCES clinical_orders(id));
 CREATE TABLE IF NOT EXISTS charge_attributions(charge_id INTEGER PRIMARY KEY REFERENCES charges(id),doctor_id INTEGER NOT NULL REFERENCES users(id),visit_id INTEGER REFERENCES crm_visits(id),source TEXT NOT NULL DEFAULT 'explicit');
 CREATE TABLE IF NOT EXISTS payment_attributions(payment_id INTEGER PRIMARY KEY REFERENCES payments(id),doctor_id INTEGER NOT NULL REFERENCES users(id),visit_id INTEGER REFERENCES crm_visits(id),source TEXT NOT NULL DEFAULT 'explicit');
 CREATE TABLE IF NOT EXISTS followups(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),doctor_id INTEGER NOT NULL REFERENCES users(id),visit_id INTEGER UNIQUE REFERENCES crm_visits(id),due_date TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'scheduled',note TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,completed_at TEXT,updated_at TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS crm_notifications(id INTEGER PRIMARY KEY,kind TEXT NOT NULL,title TEXT NOT NULL,details TEXT NOT NULL DEFAULT '{}',created_at TEXT NOT NULL,read_at TEXT,telegram_sent_at TEXT,telegram_attempts INTEGER NOT NULL DEFAULT 0,telegram_error TEXT NOT NULL DEFAULT '');
 CREATE INDEX IF NOT EXISTS crm_visit_doctor_date ON crm_visits(doctor_id,visit_at);
 CREATE INDEX IF NOT EXISTS followup_due ON followups(status,due_date,doctor_id);
 `);
}
export function migrateCrmAttribution(c) {
  if (!c.get("SELECT value FROM settings WHERE key='crm_attributions_v1'"))
    c.tx(() => {
      c.db
        .exec(`INSERT OR IGNORE INTO charge_attributions(charge_id,doctor_id,source) SELECT ch.id,a.doctor_id,'appointment' FROM charges ch JOIN appointments a ON ch.source_key='appointment:'||a.id;
   INSERT OR IGNORE INTO payment_attributions(payment_id,doctor_id,source) SELECT p.id,MIN(a.doctor_id),'migration_single_doctor' FROM payments p JOIN appointments a ON a.patient_id=p.patient_id AND a.status!='cancelled' GROUP BY p.id HAVING COUNT(DISTINCT a.doctor_id)=1;`);
      c.run("INSERT INTO settings VALUES('crm_attributions_v1','1')");
    });
  if (!c.get("SELECT value FROM settings WHERE key='crm_attributions_v2'"))
    c.tx(() => {
      c.db.exec(
        `INSERT OR IGNORE INTO charge_attributions(charge_id,doctor_id,source) SELECT ch.id,o.ordered_by,'clinical_order' FROM charges ch JOIN clinical_orders o ON ch.source_key='order:'||o.id JOIN users u ON u.id=o.ordered_by AND u.role='doctor';`,
      );
      c.run("INSERT INTO settings VALUES('crm_attributions_v2','1')");
    });
}
export class CrmMethods {
  attributeCharge(chargeId, doctorId, visitId = null) {
    this.run(
      "INSERT INTO charge_attributions(charge_id,doctor_id,visit_id) VALUES(?,?,?) ON CONFLICT(charge_id) DO UPDATE SET visit_id=COALESCE(excluded.visit_id,charge_attributions.visit_id)",
      chargeId,
      doctorId,
      visitId,
    );
  }
  attributePayment(paymentId, data, actor) {
    let doctorId = data.doctor_id ? integer(data.doctor_id, 1) : null,
      visitId = null;
    if (data.visit_id) {
      const v = this.get(
        "SELECT * FROM crm_visits WHERE id=? AND patient_id=? AND status!=?",
        Number(data.visit_id),
        Number(data.patient_id),
        "voided",
      );
      if (!v) fail("visit_not_found", 404);
      doctorId = v.doctor_id;
      visitId = v.id;
    }
    if (data.visit_id && actor.role === "cashier" && this.account(data.patient_id).charges > this.get("SELECT total FROM crm_visits WHERE id=?", Number(data.visit_id)).total) return;
    if (!doctorId) {
      const doctors = this.all(
        "SELECT DISTINCT doctor_id FROM appointments WHERE patient_id=? AND status!='cancelled'",
        Number(data.patient_id),
      );
      if (doctors.length === 1) doctorId = doctors[0].doctor_id;
    }
    if (doctorId) {
      if (
        !this.get(
          "SELECT id FROM users WHERE id=? AND role='doctor'",
          doctorId,
        ) ||
        !this.get(
          "SELECT id FROM appointments WHERE patient_id=? AND doctor_id=? AND status!='cancelled'",
          Number(data.patient_id),
          doctorId,
        )
      )
        fail("doctor_not_found");
      this.run(
        "INSERT INTO payment_attributions(payment_id,doctor_id,visit_id) VALUES(?,?,?)",
        paymentId,
        doctorId,
        visitId,
      );
    }
  }
  doctorCatalog(doctorId) {
    const doctor = this.get(
      "SELECT * FROM users WHERE id=? AND role='doctor'",
      Number(doctorId),
    );
    if (!doctor) fail("doctor_not_found");
    const configured = !!this.get(
      "SELECT doctor_id FROM doctor_tariff_profiles WHERE doctor_id=?",
      doctor.id,
    );
    return this.all(
      "SELECT s.*,d.price doctor_price,d.enabled doctor_enabled FROM services s LEFT JOIN doctor_services d ON d.service_id=s.id AND d.doctor_id=? WHERE s.active=1 ORDER BY s.name",
      doctor.id,
    ).map((s) => ({
      ...s,
      base_price: s.price,
      price: s.doctor_price ?? s.price,
      enabled:
        s.doctor_enabled !== null
          ? !!s.doctor_enabled
          : ["laboratory", "diagnostic"].includes(s.kind) ||
            (!configured &&
              (!s.department_code ||
                s.department_code === doctor.department_code)),
      price_source: s.doctor_price !== null ? "doctor" : "clinic",
    }));
  }
  resolveDoctorService(doctorId, serviceId) {
    const s = this.doctorCatalog(doctorId).find(
      (s) => s.id === Number(serviceId),
    );
    if (!s) fail("service_not_found");
    if (!s.enabled) fail("doctor_service_disabled");
    return s;
  }
  saveDoctorTariffs(data, actor) {
    permit(actor, ["admin"]);
    const doctor = this.get(
      "SELECT * FROM users WHERE id=? AND role='doctor' AND active=1",
      Number(data.doctor_id),
    );
    if (!doctor) fail("doctor_not_found");
    if (!Array.isArray(data.services) || data.services.length > 500)
      fail("invalid_service");
    const ids = new Set();
    const rows = data.services.map((row) => {
      const id = integer(row.service_id, 1);
      if (
        ids.has(id) ||
        !this.get("SELECT id FROM services WHERE id=? AND active=1", id) ||
        typeof row.enabled !== "boolean"
      )
        fail("invalid_service");
      ids.add(id);
      return {
        service_id: id,
        price: integer(row.price),
        enabled: row.enabled,
      };
    });
    return this.tx(() => {
      const before = this.doctorCatalog(doctor.id);
      this.run(
        "INSERT INTO doctor_tariff_profiles VALUES(?,?) ON CONFLICT(doctor_id) DO UPDATE SET updated_at=excluded.updated_at",
        doctor.id,
        this.stamp(),
      );
      this.run("DELETE FROM doctor_services WHERE doctor_id=?", doctor.id);
      for (const r of rows)
        this.run(
          "INSERT INTO doctor_services VALUES(?,?,?,?,?)",
          doctor.id,
          r.service_id,
          r.price,
          r.enabled ? 1 : 0,
          this.stamp(),
        );
      this.audit(actor, "doctor.tariffs", doctor.id, {
        before: before.map((s) => ({
          id: s.id,
          price: s.price,
          enabled: s.enabled,
        })),
        after: rows,
      });
      return { ok: true };
    });
  }
  createCrmVisit(data, actor) {
    permit(actor, [...front, "doctor"]);
    const doctorId = integer(data.doctor_id || actor.id, 1);
    if (actor.role === "doctor" && doctorId !== actor.id)
      fail("forbidden", 403);
    if (data.payment?.amount > 0) permit(actor, finance);
    const clinician = this.get(
      "SELECT * FROM users WHERE id=? AND role='doctor' AND active=1",
      doctorId,
    );
    if (!clinician) fail("doctor_not_found");
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(data.visit_at || ""))
      fail("invalid_date");
    const on = day(data.visit_at.slice(0, 10));
    if (on > this.today()) fail("future_visit");
    const when = new Date(data.visit_at + ":00+05:00");
    if (!Number.isFinite(+when)) fail("invalid_date");
    if (
      !Array.isArray(data.items) ||
      !data.items.length ||
      data.items.length > 60
    )
      fail("visit_services_required");
    const key = text(data.request_id, 100);
    if (!key) fail("request_id_required");
    const payload = JSON.stringify(data),
      notes = text(data.notes, 10000),
      next = data.next_visit_date ? day(data.next_visit_date) : null;
    if (next && next <= on) fail("invalid_followup");
    return this.tx(() => {
      const prior = this.get(
        "SELECT * FROM crm_visits WHERE request_id=?",
        key,
      );
      if (prior) {
        if (prior.request_payload !== payload || prior.created_by !== actor.id)
          fail("request_conflict", 409);
        return this.crmVisit(prior.id, actor);
      }
      if (actor.role === "cashier" && !this.get("SELECT id FROM cash_shifts WHERE actor_id=? AND status='open'", actor.id)) fail("cash_shift_required", 409);
      let p;
      if (data.patient_id) {
        p = this.clinicalPatient(Number(data.patient_id), actor);
      } else if (data.patient) {
        p = this.createPatient(
          { ...data.patient, sex: data.patient.sex || "other" },
          actor,
          true,
        );
      } else fail("patient_required");
      let a = data.appointment_id
        ? this.get(
            "SELECT * FROM appointments WHERE id=?",
            Number(data.appointment_id),
          )
        : null;
      if (
        data.appointment_id &&
        (!a ||
          a.patient_id !== p.id ||
          a.doctor_id !== doctorId ||
          a.status === "cancelled" ||
          (this.counterOnly && actor.role === "cashier" && a.status !== "waiting") ||
          this.get("SELECT id FROM crm_visits WHERE appointment_id=?", a.id))
      )
        fail("invalid_appointment");
      const posted = a
        ? this.get(
            "SELECT ch.* FROM charges ch WHERE source_key=? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=ch.id)",
            `appointment:${a.id}`,
          )
        : null;
      const seen = new Set(),
        items = data.items.map((row) => {
          const sid = integer(row.service_id, 1);
          if (seen.has(sid)) fail("duplicate_service");
          seen.add(sid);
          const quantity = integer(row.quantity ?? 1, 1, 100);
          let s =
              posted && a.service_id === sid
                ? this.get("SELECT * FROM services WHERE id=?", sid)
                : this.resolveDoctorService(doctorId, sid),
            price = s.price;
          if (posted && a.service_id === sid) {
            if (quantity !== 1) fail("booked_service_locked");
            price = posted.amount;
          }
          if (["laboratory", "diagnostic"].includes(s.kind) && quantity !== 1)
            fail("diagnostic_quantity");
          return {
            service: s,
            quantity,
            unit_price: price,
            amount: integer(price * quantity),
          };
        });
      if (posted && !items.some((i) => i.service.id === a.service_id))
        fail("booked_service_required");
      const total = integer(items.reduce((n, i) => n + i.amount, 0));
      if (!a && actor.role === "cashier") a = this.createAppointment({patient_id:p.id,doctor_id:doctorId,start_at:data.visit_at,duration_minutes:30},actor);
      if (!a) {
        const aid = this.run(
          "INSERT INTO appointments(patient_id,doctor_id,start_at,end_at,status,created_at) VALUES(?,?,?,?,'completed',?)",
          p.id,
          doctorId,
          when.toISOString(),
          new Date(+when + 30 * 60000).toISOString(),
          this.stamp(),
        );
        a = this.get("SELECT * FROM appointments WHERE id=?", aid);
      } else
        this.run("UPDATE appointments SET status='completed' WHERE id=?", a.id);
      const id = this.run(
        "INSERT INTO crm_visits(number,appointment_id,patient_id,doctor_id,visit_at,notes,total,request_id,request_payload,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
        "pending:" + key,
        a.id,
        p.id,
        doctorId,
        when.toISOString(),
        notes,
        total,
        key,
        payload,
        actor.id,
        this.stamp(),
      );
      this.run(
        "UPDATE crm_visits SET number=? WHERE id=?",
        "DH-V-" + String(id).padStart(6, "0"),
        id,
      );
      if (actor.role === "cashier") {
        this.run("UPDATE appointments SET status='waiting' WHERE id=?", a.id);
        this.run("UPDATE crm_visits SET status='waiting' WHERE id=?", id);
        this.run("INSERT INTO counter_registrations(appointment_id,visit_id,cashier_id) VALUES(?,?,?) ON CONFLICT(appointment_id) DO UPDATE SET visit_id=excluded.visit_id", a.id, id, actor.id);
      }
      for (const [index, item] of items.entries()) {
        let chargeId = null,
          orderId = null;
        const s = item.service;
        if (posted && s.id === a.service_id) chargeId = posted.id;
        else if (["laboratory", "diagnostic"].includes(s.kind)) {
          const order = this.createOrder(
            {
              patient_id: p.id,
              service_id: s.id,
              request_id: `visit:${id}:order:${index}`,
              notes,
            },
            actor,
            { unit_price: item.unit_price, doctor_id: doctorId },
          );
          orderId = order.id;
          chargeId =
            this.get(
              "SELECT id FROM charges WHERE source_key=?",
              `order:${order.id}`,
            )?.id || null;
        } else if (item.amount > 0)
          chargeId = this.insertCharge(
            {
              patient_id: p.id,
              title: s.name + (item.quantity > 1 ? " × " + item.quantity : ""),
              amount: item.amount,
              category: s.kind,
              source_key: `visit:${id}:item:${index}`,
            },
            actor,
          ).id;
        if (chargeId) this.attributeCharge(chargeId, doctorId, id);
        this.run(
          "INSERT INTO crm_visit_items(visit_id,service_id,service_name,quantity,unit_price,amount,charge_id,order_id) VALUES(?,?,?,?,?,?,?,?)",
          id,
          s.id,
          s.name,
          item.quantity,
          item.unit_price,
          item.amount,
          chargeId,
          orderId,
        );
      }
      this.run(
        "UPDATE followups SET status='completed',completed_at=?,updated_at=? WHERE patient_id=? AND doctor_id=? AND status='scheduled' AND due_date<=?",
        this.stamp(),
        this.stamp(),
        p.id,
        doctorId,
        on,
      );
      if (next)
        this.run(
          "INSERT INTO followups(patient_id,doctor_id,visit_id,due_date,created_at,updated_at) VALUES(?,?,?,?,?,?)",
          p.id,
          doctorId,
          id,
          next,
          this.stamp(),
          this.stamp(),
        );
      if (actor.role === "cashier" && Number(data.payment?.amount || 0) !== this.account(p.id).debt) fail("full_payment_required", 409);
      if (Number(data.payment?.amount) > 0) {
        const paid = this.payment(
          {
            patient_id: p.id,
            amount: data.payment.amount,
            method: data.payment.method,
            kind: "payment",
            visit_id: id,
            request_id: "crm-visit-payment:" + id,
          },
          actor,
        );
        if (actor.role === "cashier") this.run("UPDATE counter_registrations SET payment_id=? WHERE appointment_id=?", paid.id, a.id);
      }
      this.audit(actor, "visit.create", id, {
        patient_id: p.id,
        doctor_id: doctorId,
        total,
        appointment_id: a.id,
      });
      this.crmNotify("visit", "New visit recorded", {
        visit_id: id,
        doctor_id: doctorId,
      });
      return this.crmVisit(id, actor);
    });
  }
  crmVisit(id, actor) {
    permit(actor, [
      "admin",
      "manager",
      "reception",
      "doctor",
      "nurse",
      "cashier",
    ]);
    const v = this.get(
      "SELECT v.*,p.name patient_name,p.chart_number,p.phone,u.name doctor_name FROM crm_visits v JOIN patients p ON p.id=v.patient_id JOIN users u ON u.id=v.doctor_id WHERE v.id=?",
      Number(id),
    );
    if (!v) fail("visit_not_found", 404);
    if (actor.role === "doctor" && v.doctor_id !== actor.id)
      fail("forbidden", 403);
    v.items = this.all(
      "SELECT i.*,cv.charge_id voided FROM crm_visit_items i LEFT JOIN charge_voids cv ON cv.charge_id=i.charge_id WHERE visit_id=? ORDER BY i.id",
      v.id,
    );
    if (!["admin", "doctor", "nurse"].includes(actor.role)) delete v.notes;
    v.followup =
      this.get("SELECT * FROM followups WHERE visit_id=?", v.id) || null;
    if ([...finance, "doctor"].includes(actor.role))
      v.payment =
        this.get(
          "SELECT p.* FROM payments p WHERE p.id IN (SELECT payment_id FROM payment_attributions WHERE visit_id=? UNION SELECT payment_id FROM counter_registrations WHERE visit_id=?) ORDER BY p.id LIMIT 1",
          v.id, v.id,
        ) || null;
    return v;
  }
  voidCrmVisit(data, actor) {
    permit(actor, ["admin"]);
    const reason = text(data.reason, 1000);
    if (!reason) fail("reason_required");
    return this.tx(() => {
      const v = this.crmVisit(data.id, actor);
      if (v.status === "voided") return { ok: true };
      for (const i of v.items)
        if (i.charge_id) this.insertVoid(i.charge_id, reason, actor);
      this.run(
        "UPDATE crm_visits SET status='voided',void_reason=?,voided_at=? WHERE id=?",
        reason,
        this.stamp(),
        v.id,
      );
      this.run(
        "UPDATE appointments SET status='cancelled' WHERE id=?",
        v.appointment_id,
      );
      this.run(
        "UPDATE followups SET status='dismissed',note=?,updated_at=? WHERE visit_id=? AND status='scheduled'",
        reason,
        this.stamp(),
        v.id,
      );
      this.audit(actor, "visit.void", v.id, { reason, total: v.total });
      this.crmNotify("visit_void", "Visit charges voided", { visit_id: v.id });
      return { ok: true };
    });
  }
  updateFollowup(data, actor) {
    permit(actor, [...front, "doctor"]);
    return this.tx(() => {
      const r = this.get("SELECT * FROM followups WHERE id=?", Number(data.id));
      if (!r) fail("not_found", 404);
      if (actor.role === "doctor" && r.doctor_id !== actor.id)
        fail("forbidden", 403);
      if (r.status !== "scheduled") fail("invalid_status");
      const status = data.status || "scheduled",
        note = text(data.note, 1000);
      if (!["scheduled", "completed", "dismissed"].includes(status))
        fail("invalid_status");
      if (status === "dismissed" && !note) fail("reason_required");
      const due = data.due_date ? day(data.due_date) : r.due_date;
      this.run(
        "UPDATE followups SET status=?,due_date=?,note=?,completed_at=?,updated_at=? WHERE id=?",
        status,
        due,
        note,
        status === "completed" ? this.stamp() : null,
        this.stamp(),
        r.id,
      );
      this.audit(actor, "followup.update", r.id, {
        before: r,
        after: { status, due_date: due, note },
      });
      return { ok: true };
    });
  }
  doctorAccount(patientId, doctorId) {
    const charges = this.get(
        "SELECT COALESCE(SUM(c.amount),0) n FROM charges c JOIN charge_attributions a ON a.charge_id=c.id WHERE c.patient_id=? AND a.doctor_id=? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=c.id)",
        patientId,
        doctorId,
      ).n,
      paid = this.get(
        "SELECT COALESCE(SUM(CASE WHEN p.kind='refund' THEN -p.amount ELSE p.amount END),0) n FROM payments p JOIN payment_attributions a ON a.payment_id=p.id WHERE p.patient_id=? AND a.doctor_id=?",
        patientId,
        doctorId,
      ).n;
    return {
      charges,
      paid,
      debt: Math.max(0, charges - paid),
      credit: Math.max(0, paid - charges),
    };
  }
  crmState(actor) {
    permit(actor, [
      "admin",
      "manager",
      "reception",
      "doctor",
      "nurse",
      "cashier",
    ]);
    const own = actor.role === "doctor",
      where = own ? " WHERE v.doctor_id=?" : "",
      params = own ? [actor.id] : [];
    const visits = this.all(
      `SELECT v.id,v.number,v.appointment_id,v.patient_id,v.doctor_id,v.visit_at,v.status,v.total,p.name patient_name,p.chart_number,u.name doctor_name FROM crm_visits v JOIN patients p ON p.id=v.patient_id JOIN users u ON u.id=v.doctor_id${where} ORDER BY v.visit_at DESC LIMIT 1500`,
      ...params,
    );
    const followups = this.all(
      `SELECT f.*,p.name patient_name,p.chart_number,p.phone,u.name doctor_name FROM followups f JOIN patients p ON p.id=f.patient_id JOIN users u ON u.id=f.doctor_id WHERE f.status='scheduled'${own ? " AND f.doctor_id=?" : ""} ORDER BY f.due_date`,
      ...params,
    ).map((f) => ({ ...f, overdue: f.due_date < this.today() }));
    const result = {
      visits,
      followups,
      catalog: own
        ? this.doctorCatalog(actor.id).filter((s) => s.enabled)
        : null,
    };
    if ([...finance, "doctor"].includes(actor.role)) {
      result.report = this.crmReport(
        { from: this.today(), to: this.today() },
        actor,
      );
      result.month_report = this.crmReport(
        { from: this.today().slice(0, 7) + "-01", to: this.today() },
        actor,
      );
      result.week_report = this.crmReport(
        {
          from: new Date(Date.parse(this.today()) - 6 * 86400000)
            .toISOString()
            .slice(0, 10),
          to: this.today(),
        },
        actor,
      );
    }
    if (actor.role === "admin")
      result.notifications = this.all(
        "SELECT * FROM crm_notifications ORDER BY id DESC LIMIT 100",
      ).map((n) => ({ ...n, details: JSON.parse(n.details) }));
    return result;
  }
  crmReport(data, actor) {
    permit(actor, [...finance, "doctor"]);
    const from = day(data.from || this.today()),
      to = day(data.to || this.today());
    if (from > to) fail("invalid_range");
    let doctorId = data.doctor_id ? integer(data.doctor_id, 1) : null;
    if (actor.role === "doctor") {
      if (doctorId && doctorId !== actor.id) fail("forbidden", 403);
      doctorId = actor.id;
    }
    const [start, end] = bounds(from, to),
      filter = doctorId ? " AND a.doctor_id=?" : "",
      args = doctorId ? [doctorId] : [];
    const payments = this.all(
      `SELECT p.id,p.patient_id,p.amount,p.kind,p.method,p.created_at,a.doctor_id,a.visit_id,a.source,pn.name patient_name,pn.chart_number,u.name doctor_name FROM payments p LEFT JOIN payment_attributions a ON a.payment_id=p.id JOIN patients pn ON pn.id=p.patient_id LEFT JOIN users u ON u.id=a.doctor_id WHERE p.created_at>=? AND p.created_at<?${filter} ORDER BY p.created_at DESC`,
      start,
      end,
      ...args,
    );
    const charges = this.all(
      `SELECT c.amount,a.doctor_id FROM charges c LEFT JOIN charge_attributions a ON a.charge_id=c.id WHERE c.created_at>=? AND c.created_at<? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=c.id)${filter}`,
      start,
      end,
      ...args,
    );
    const visits = this.all(
      `SELECT ap.doctor_id,ap.status,COUNT(*) count FROM appointments ap LEFT JOIN crm_visits v ON v.appointment_id=ap.id WHERE ap.status='completed' AND COALESCE(v.visit_at,ap.start_at)>=? AND COALESCE(v.visit_at,ap.start_at)<?${doctorId ? " AND ap.doctor_id=?" : ""} GROUP BY ap.doctor_id,ap.status`,
      start,
      end,
      ...args,
    );
    const received = payments
        .filter((p) => p.kind !== "refund")
        .reduce((n, p) => n + p.amount, 0),
      refunded = payments
        .filter((p) => p.kind === "refund")
        .reduce((n, p) => n + p.amount, 0),
      performance = this.all(
        "SELECT id,name,department_code FROM users WHERE role='doctor'" +
          (doctorId ? " AND id=?" : ""),
        ...args,
      ).map((u) => ({
        ...u,
        visits: visits
          .filter((v) => v.doctor_id === u.id && v.status === "completed")
          .reduce((n, v) => n + v.count, 0),
        billed: charges
          .filter((c) => c.doctor_id === u.id)
          .reduce((n, c) => n + c.amount, 0),
        received: payments
          .filter((p) => p.doctor_id === u.id && p.kind !== "refund")
          .reduce((n, p) => n + p.amount, 0),
        refunded: payments
          .filter((p) => p.doctor_id === u.id && p.kind === "refund")
          .reduce((n, p) => n + p.amount, 0),
      }));
    const daily = {};
    for (const p of payments) {
      const d = new Date(Date.parse(p.created_at) + 5 * 3600000)
        .toISOString()
        .slice(0, 10);
      daily[d] = (daily[d] || 0) + (p.kind === "refund" ? -p.amount : p.amount);
    }
    return {
      from,
      to,
      doctor_id: doctorId,
      received,
      refunded,
      net_received: received - refunded,
      billed: charges.reduce((n, c) => n + c.amount, 0),
      visits: visits
        .filter((v) => v.status === "completed")
        .reduce((n, v) => n + v.count, 0),
      unattributed_received: payments
        .filter((p) => !p.doctor_id && p.kind !== "refund")
        .reduce((n, p) => n + p.amount, 0),
      performance,
      payments,
      daily: Object.entries(daily)
        .sort()
        .map(([day, amount]) => ({ day, amount })),
      by_method: ["cash", "card", "transfer"].map((method) => ({
        method,
        amount: payments
          .filter((p) => p.method === method)
          .reduce(
            (n, p) => n + (p.kind === "refund" ? -p.amount : p.amount),
            0,
          ),
      })),
    };
  }
  crmNotify(kind, title, details = {}) {
    return this.run(
      "INSERT INTO crm_notifications(kind,title,details,created_at) VALUES(?,?,?,?)",
      kind,
      title,
      JSON.stringify(details),
      this.stamp(),
    );
  }
}
