import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/server.mjs";
test("Telegram login HTTP uses single-use links and scoped sessions", async (t) => {
  const app = await createApp({
    file: ":memory:",
    seed: true,
    telegramOptions: {
      token: "test-token",
      botUsername: "demo_bot",
      publicUrl: "https://clinic.example",
      fetcher: () => {
        throw new Error("No network expected");
      },
    },
  });
  await new Promise((r) => app.server.listen(0, "127.0.0.1", r));
  t.after(async () => {
    await new Promise((r) => app.server.close(r));
    app.clinic.close();
  });
  assert.ok(app.telegram);
  const base = "http://127.0.0.1:" + app.server.address().port;
  const code = app.telegram.createLinkCode({ id: 3, role: "doctor" });
  app.telegram.bind(code.code, "1003", "1003");
  const token = app.telegram.createLoginToken("1003");
  const login = await fetch(base + "/api/telegram/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token }),
  });
  assert.equal(login.status, 200);
  const auth = await login.json();
  assert.equal(auth.user.id, 3);
  assert.match(login.headers.get("set-cookie"), /HttpOnly/);
  const headers = { cookie: login.headers.get("set-cookie").split(";")[0] };
  const state = await (await fetch(base + "/api/state", { headers })).json();
  assert.equal(state.user.role, "doctor");
  assert.equal(state.crm.report.doctor_id, 3);
  assert.equal(
    (
      await fetch(base + "/api/telegram/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token }),
      })
    ).status,
    401,
  );
  app.telegram.unlink({ id: 3, role: "doctor" });
  assert.equal((await fetch(base + "/api/state", { headers })).status, 401);
});
