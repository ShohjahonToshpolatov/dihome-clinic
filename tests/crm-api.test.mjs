import test from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { createApp } from "../src/server.mjs";
test("CRM workspaces HTTP contract", async (t) => {
  const app = await createApp({
    file: ":memory:",
    seed: true,
    now: () => new Date("2026-12-22T07:00:00Z"),
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    await new Promise((r) => app.server.close(r));
    app.clinic.close();
  });
  const base = "http://127.0.0.1:" + app.server.address().port;
  async function auth(username) {
    const r = await fetch(base + "/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password: "Demo2026!" }),
    });
    const d = await r.json();
    return {
      cookie: r.headers.get("set-cookie").split(";")[0],
      "x-csrf-token": d.csrf,
      "content-type": "application/json",
    };
  }
  const owner = await auth("admin"),
    doc = await auth("doctor"),
    other = await auth("doctor2"),
    rec = await auth("reception");
  const get = (p, h = owner) => fetch(base + "/api/" + p, { headers: h }),
    post = (p, d, h = owner) =>
      fetch(base + "/api/" + p, {
        method: "POST",
        headers: h,
        body: JSON.stringify(d),
      });
  let visit;
  const existingDoctorReceipts = app.clinic.crmReport(
    { from: "2026-12-01", to: "2026-12-31" },
    { id: 3, role: "doctor" },
  ).received;
  await t.test(
    "owner dashboard exposes doctor performance and clinical users get scoped CRM state",
    async () => {
      const s = await (await get("state")).json();
      assert.ok(s.crm);
      assert.ok(s.crm.month_report.performance.length >= 2);
      const limited = await (await get("state", doc)).json();
      assert.equal(limited.crm.report.doctor_id, 3);
      assert.equal(limited.users, undefined);
      assert.equal(limited.crm.notifications, undefined);
    },
  );
  await t.test(
    "quick entry and doctor tariff endpoints are connected and permission checked",
    async () => {
      const service = app.clinic.get(
        "SELECT * FROM services WHERE name='LOR konsultatsiyasi'",
      );
      const tariff = await post("crm/tariffs", {
        doctor_id: 3,
        services: [{ service_id: service.id, enabled: true, price: 180000 }],
      });
      assert.equal(tariff.status, 201);
      assert.equal(
        (await post("crm/tariffs", { doctor_id: 3, services: [] }, doc)).status,
        403,
      );
      const r = await post("crm/visits", {
        patient: { name: "=DEMO XLSX Patient", sex: "male" },
        doctor_id: 3,
        visit_at: "2026-12-22T12:00",
        items: [{ service_id: service.id, quantity: 1 }],
        payment: { amount: 100000, method: "cash" },
        next_visit_date: "2026-12-29",
        notes: "Clinical demo private",
        request_id: "http-quick",
      });
      assert.equal(r.status, 201);
      visit = await r.json();
      assert.equal(visit.total, 180000);
      assert.equal((await get("crm/visits/" + visit.id, other)).status, 403);
      const front = await (await get("crm/visits/" + visit.id, rec)).json();
      assert.equal(front.notes, undefined);
    },
  );
  await t.test(
    "doctor can read own tariffs and report but cannot request another doctors figures",
    async () => {
      assert.equal((await get("crm/tariffs?doctor_id=3", doc)).status, 200);
      assert.equal((await get("crm/tariffs?doctor_id=8", doc)).status, 403);
      assert.equal((await get("crm/report?doctor_id=8", doc)).status, 403);
      const r = await (
        await get("crm/report?from=2026-12-01&to=2026-12-31", doc)
      ).json();
      assert.equal(r.received, existingDoctorReceipts + 100000);
      assert.ok(r.payments.every((p) => p.doctor_id === 3));
    },
  );
  await t.test(
    "exports are valid XLSX and entered text cannot turn into a spreadsheet formula",
    async () => {
      const r = await get("crm/export?type=patients");
      assert.equal(r.status, 200);
      assert.match(r.headers.get("content-type"), /spreadsheetml/);
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(Buffer.from(await r.arrayBuffer()));
      const rows = wb.worksheets[0].getSheetValues();
      const cell = rows.flat().find((v) => v === "=DEMO XLSX Patient");
      assert.equal(cell, "=DEMO XLSX Patient");
      const scoped = await get(
        "crm/export?type=report&from=2026-12-01&to=2026-12-31",
        doc,
      );
      assert.equal(scoped.status, 200);
    },
  );
  await t.test(
    "follow-up actions are restricted to responsible doctor and notifications to owner",
    async () => {
      const id = app.clinic.get(
        "SELECT id FROM followups WHERE visit_id=?",
        visit.id,
      ).id;
      assert.equal(
        (
          await post(
            "crm/followups",
            { id, status: "dismissed", note: "Demo" },
            other,
          )
        ).status,
        403,
      );
      assert.equal(
        (
          await post(
            "crm/followups",
            {
              id,
              status: "scheduled",
              due_date: "2027-01-02",
              note: "Demo new date",
            },
            doc,
          )
        ).status,
        201,
      );
      assert.equal((await get("crm/notifications", doc)).status, 403);
      assert.equal((await get("crm/notifications")).status, 200);
    },
  );
});
