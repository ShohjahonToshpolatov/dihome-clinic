import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
test("help HTTP contract enforces authentication CSRF and role scope", async (t) => {
  const app = await createApp({
    file: ":memory:",
    seed: true,
    helpOptions: { geminiKey: "", deepseekKey: "" },
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    await new Promise((r) => app.server.close(r));
    app.clinic.close();
  });
  const base = "http://127.0.0.1:" + app.server.address().port;
  const login = async (username) => {
    const r = await fetch(base + "/api/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username, password: "Demo2026!" }),
    });
    const s = await r.json();
    return {
      cookie: r.headers.get("set-cookie").split(";")[0],
      "x-csrf-token": s.csrf,
      "content-type": "application/json",
    };
  };
  assert.equal((await fetch(base + "/api/help")).status, 401);
  const cashier = await login("cashier"),
    doctor = await login("doctor"),
    owner = await login("admin");
  const manual = await fetch(base + "/api/help?lang=ru", { headers: cashier });
  assert.equal(manual.status, 200);
  const m = await manual.json();
  assert.equal(m.role, "cashier");
  assert.ok(m.articles.some((a) => a.id === "cash-payment"));
  assert.ok(!m.articles.some((a) => a.id === "doctor-note"));
  assert.ok(!JSON.stringify(m).includes("API_KEY="));
  const post = (d, h = cashier) =>
    fetch(base + "/api/help/chat", {
      method: "POST",
      headers: h,
      body: JSON.stringify(d),
    });
  assert.equal(
    (
      await post(
        { question: "Chek chiqarish" },
        { cookie: cashier.cookie, "content-type": "application/json" },
      )
    ).status,
    403,
  );
  let r = await post({ question: "Tashxisni qanday yozaman?", role: "admin" });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).status, "out_of_scope");
  r = await post({ question: "Tashxisni qayerga yozaman?" }, doctor);
  assert.ok((await r.json()).articles.some((a) => a.id === "doctor-note"));
  r = await post({ question: "Xodim loginini qanday ochaman?" }, owner);
  assert.ok((await r.json()).articles.some((a) => a.id === "owner-staff"));
  assert.equal((await post({ question: "" })).status, 400);
  assert.equal((await post({ question: "x".repeat(801) })).status, 400);
  for (const asset of ["/help-ui.mjs", "/help.css", "/help-i18n.mjs"])
    assert.equal((await fetch(base + asset)).status, 200);
  assert.equal((await fetch(base + "/src/help-manual.mjs")).status, 404);
  app.clinic.run(
    "UPDATE users SET must_change_password=1 WHERE username=?",
    "cashier",
  );
  assert.equal(
    (await fetch(base + "/api/help", { headers: cashier })).status,
    403,
  );
});
