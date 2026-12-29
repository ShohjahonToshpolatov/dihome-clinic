import test from "node:test";
import assert from "node:assert/strict";
import { Clinic } from "../src/clinic.mjs";
const module = await import("../src/telegram.mjs").catch(() => ({}));
const owner = { id: 1, role: "admin", name: "Owner" },
  doctor = { id: 3, role: "doctor", name: "Doctor" };
function setup(t) {
  assert.equal(typeof module.TelegramBridge, "function");
  const c = new Clinic({
    seed: false,
    now: () => new Date("2026-12-22T07:00:00Z"),
  });
  t.after(() => c.close());
  const calls = [];
  const b = new module.TelegramBridge(c, {
    token: "test-token",
    botUsername: "DiHome_test_bot",
    publicUrl: "https://clinic.example",
    fetcher: async (url, options) => {
      calls.push({
        method: url.split("/").at(-1),
        payload: JSON.parse(options.body),
      });
      return { ok: true, json: async () => ({ ok: true, result: true }) };
    },
  });
  return { c, b, calls };
}
test('camera Telegram alerts include event time and open the camera dashboard',async t=>{
  const {c,b,calls}=setup(t);b.bind(b.createLinkCode(owner).code,'1001','1001');
  c.run('INSERT INTO crm_notifications(kind,title,details,created_at) VALUES(?,?,?,?)','camera_review','Reception hodisasi',JSON.stringify({occurred_at:'2026-12-22T07:00:00Z'}),c.stamp());
  await b.deliverNotifications();const message=calls.find(c=>c.method==='sendMessage').payload;
  assert.match(message.text,/12:00:00/);assert.equal(message.reply_markup.inline_keyboard[0][0].url,'https://clinic.example/#camera');
});
test('cash AI Telegram is opt-in and excludes image and patient details',async t=>{
 const {c,b,calls}=setup(t);b.bind(b.createLinkCode(owner).code,'1001','1001');
 const details={occurred_at:c.stamp(),camera_id:'2',priority:'high',correlation:'no_cash_record',telegram_enabled:false};
 c.run('INSERT INTO crm_notifications(kind,title,details,created_at) VALUES(?,?,?,?)','cash_ai_review','Test',JSON.stringify(details),c.stamp());await b.deliverNotifications();assert.equal(calls.filter(x=>x.method==='sendMessage').length,0);
 details.telegram_enabled=true;c.run('INSERT INTO crm_notifications(kind,title,details,created_at) VALUES(?,?,?,?)','cash_ai_review','Test',JSON.stringify(details),c.stamp());await b.deliverNotifications();const messages=calls.filter(x=>x.method==='sendMessage');assert.equal(messages.length,1);assert.match(messages[0].payload.text,/Owner tekshiruvi/);assert.equal(messages[0].payload.photo,undefined);
});
test("unconfigured Telegram does not make network calls and reports setup status", (t) => {
  const { c, calls } = setup(t);
  const b = new module.TelegramBridge(c, {
    token: "",
    fetcher: () => {
      throw new Error("Network must not be called");
    },
  });
  assert.equal(b.status(owner).configured, false);
  assert.throws(() => b.createLinkCode(owner), /telegram_not_configured/);
  assert.equal(calls.length, 0);
});
test("binding code is single use and links one Telegram identity to one employee", (t) => {
  const { b } = setup(t);
  const code = b.createLinkCode(doctor);
  assert.ok(code.code);
  b.bind(code.code, "1003", "1003");
  assert.equal(b.status(doctor).linked, true);
  assert.throws(
    () => b.bind(code.code, "1004", "1004"),
    /telegram_link_invalid/,
  );
  const other = b.createLinkCode(owner);
  assert.throws(
    () => b.bind(other.code, "1003", "1003"),
    /telegram_already_linked/,
  );
});
test("initial password change cannot be skipped by Telegram binding", (t) => {
  const { c, b } = setup(t);
  c.run("UPDATE users SET must_change_password=1 WHERE id=3");
  assert.throws(() => b.createLinkCode(doctor), /password_change_required/);
});
test("Telegram login token expires and cannot be used twice", (t) => {
  const { c, b } = setup(t);
  b.bind(b.createLinkCode(doctor).code, "1003", "1003");
  const token = b.createLoginToken("1003");
  assert.equal(b.consumeLogin(token).id, 3);
  assert.throws(() => b.consumeLogin(token), /telegram_login_invalid/);
  const expired = b.createLoginToken("1003");
  c.now = () => new Date("2026-12-22T07:10:00Z");
  assert.throws(() => b.consumeLogin(expired), /telegram_login_invalid/);
});
test("disabled users and unlinked accounts cannot use issued login tokens", (t) => {
  const { c, b } = setup(t);
  b.bind(b.createLinkCode(doctor).code, "1003", "1003");
  const token = b.createLoginToken("1003");
  c.run("UPDATE users SET active=0 WHERE id=3");
  assert.throws(() => b.consumeLogin(token), /telegram_login_invalid/);
  c.run("UPDATE users SET active=1 WHERE id=3");
  b.unlink(doctor);
  assert.throws(() => b.createLoginToken("1003"), /telegram_login_invalid/);
});
test("private bot start links account and issues an expiring login button", async (t) => {
  const { b, calls } = setup(t),
    code = b.createLinkCode(doctor);
  await b.handleUpdate({
    update_id: 1,
    message: {
      chat: { id: 1003, type: "private" },
      from: { id: 1003 },
      text: "/start " + code.code,
    },
  });
  assert.equal(b.status(doctor).linked, true);
  assert.equal(calls[0].method, "sendMessage");
  assert.match(
    calls[0].payload.reply_markup.inline_keyboard[0][0].url,
    /https:\/\/clinic.example\/telegram-login\?token=/,
  );
});
test("owner alerts omit patient medical and financial details", async (t) => {
  const { c, b, calls } = setup(t);
  b.bind(b.createLinkCode(owner).code, "1001", "1001");
  c.crmNotify("refund", "Refund recorded", {
    patient_name: "PRIVATE PATIENT",
    diagnosis: "PRIVATE DIAGNOSIS",
    amount: 12345,
  });
  await b.deliverNotifications();
  assert.ok(calls.length);
  const raw = JSON.stringify(calls);
  assert.doesNotMatch(raw, /PRIVATE|12345/);
  assert.ok(
    c.get(
      "SELECT telegram_sent_at FROM crm_notifications ORDER BY id DESC LIMIT 1",
    ).telegram_sent_at,
  );
});
test("relinking Telegram revokes sessions issued through the previous Telegram identity", (t) => {
  const { c, b } = setup(t);
  const first = b.createLinkCode(doctor);
  b.bind(first.code, "1003", "1003");
  c.run(
    "INSERT INTO sessions VALUES(?,?,?,?)",
    "a".repeat(64),
    doctor.id,
    "csrf",
    "2026-12-23T00:00:00Z",
  );
  c.run("INSERT INTO telegram_sessions VALUES(?,?)", "a".repeat(64), doctor.id);
  const next = b.createLinkCode(doctor);
  b.bind(next.code, "2003", "2003");
  assert.equal(
    c.get("SELECT token FROM sessions WHERE user_id=?", doctor.id),
    undefined,
  );
});
