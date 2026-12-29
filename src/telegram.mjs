import { randomBytes, createHash } from "node:crypto";
import { fail, permit } from "./errors.mjs";
import { translate } from "../public/i18n.mjs";
const digest = (value) =>
  createHash("sha256")
    .update(String(value || ""))
    .digest("hex");
export class TelegramBridge {
  constructor(
    clinic,
    {
      token = process.env.CLINIC_TELEGRAM_TOKEN || "",
      botUsername = process.env.CLINIC_TELEGRAM_BOT_USERNAME || "",
      publicUrl = process.env.CLINIC_PUBLIC_URL || "",
      fetcher = fetch,
    } = {},
  ) {
    this.c = clinic;
    this.token = token;
    this.botUsername = botUsername.replace(/^@/, "");
    this.fetcher = fetcher;
    this.running = false;
    this.abort = null;
    this.publicUrl = "";
    try {
      const u = new URL(publicUrl);
      if (u.protocol === "https:" && !u.username && !u.password)
        this.publicUrl = u.origin;
    } catch {}
    clinic.db
      .exec(`CREATE TABLE IF NOT EXISTS telegram_links(user_id INTEGER PRIMARY KEY REFERENCES users(id),telegram_id TEXT UNIQUE NOT NULL,chat_id TEXT NOT NULL,linked_at TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS telegram_link_codes(code_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),expires_at TEXT NOT NULL);
   CREATE TABLE IF NOT EXISTS telegram_login_tokens(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),expires_at TEXT NOT NULL,used_at TEXT);
   CREATE TABLE IF NOT EXISTS telegram_sessions(token TEXT PRIMARY KEY REFERENCES sessions(token) ON DELETE CASCADE,user_id INTEGER NOT NULL REFERENCES users(id));`);
  }
  status(actor) {
    const owner = this.c.get(
      "SELECT l.user_id FROM telegram_links l JOIN users u ON u.id=l.user_id WHERE u.active=1 AND u.role='admin' LIMIT 1",
    );
    return {
      configured: !!this.token,
      bot_username: this.botUsername,
      public_url_ready: !!this.publicUrl,
      linked: !!this.c.get(
        "SELECT user_id FROM telegram_links WHERE user_id=?",
        actor.id,
      ),
      owner_linked: !!owner,
    };
  }
  createLinkCode(actor, targetId = actor.id) {
    if (!this.token) fail("telegram_not_configured", 409);
    if (Number(targetId) !== actor.id) permit(actor, ["admin"]);
    const user = this.c.get(
      "SELECT * FROM users WHERE id=? AND active=1",
      Number(targetId),
    );
    if (!user) fail("not_found", 404);
    if (user.must_change_password) fail("password_change_required", 403);
    const code = randomBytes(16).toString("base64url"),
      expires = new Date(+this.c.now() + 15 * 60000).toISOString();
    this.c.tx(() => {
      this.c.run("DELETE FROM telegram_link_codes WHERE user_id=?", user.id);
      this.c.run(
        "INSERT INTO telegram_link_codes VALUES(?,?,?)",
        digest(code),
        user.id,
        expires,
      );
    });
    return {
      code,
      expires_at: expires,
      bot_url: this.botUsername
        ? "https://t.me/" +
          encodeURIComponent(this.botUsername) +
          "?start=" +
          encodeURIComponent(code)
        : null,
    };
  }
  bind(code, telegramId, chatId) {
    if (
      !/^[A-Za-z0-9_-]{20,40}$/.test(String(code || "")) ||
      !/^\d{1,20}$/.test(String(telegramId)) ||
      String(chatId) !== String(telegramId)
    )
      fail("telegram_link_invalid", 400);
    return this.c.tx(() => {
      const row = this.c.get(
        "SELECT l.*,u.active,u.must_change_password,u.name,u.role FROM telegram_link_codes l JOIN users u ON u.id=l.user_id WHERE code_hash=? AND expires_at>?",
        digest(code),
        this.c.stamp(),
      );
      if (!row || !row.active || row.must_change_password)
        fail("telegram_link_invalid", 400);
      const used = this.c.get(
        "SELECT user_id FROM telegram_links WHERE telegram_id=?",
        String(telegramId),
      );
      if (used && used.user_id !== row.user_id)
        fail("telegram_already_linked", 409);
      this.c.run(
        "DELETE FROM sessions WHERE token IN (SELECT token FROM telegram_sessions WHERE user_id=?)",
        row.user_id,
      );
      this.c.run(
        "INSERT INTO telegram_links VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET telegram_id=excluded.telegram_id,chat_id=excluded.chat_id,linked_at=excluded.linked_at",
        row.user_id,
        String(telegramId),
        String(chatId),
        this.c.stamp(),
      );
      this.c.run(
        "DELETE FROM telegram_link_codes WHERE user_id=?",
        row.user_id,
      );
      this.c.run(
        "DELETE FROM telegram_login_tokens WHERE user_id=?",
        row.user_id,
      );
      this.c.audit(
        { id: row.user_id, name: row.name, role: row.role },
        "telegram.link",
        row.user_id,
      );
      return { id: row.user_id, name: row.name };
    });
  }
  createLoginToken(telegramId) {
    if (!this.publicUrl) fail("telegram_not_configured", 409);
    const u = this.c.get(
      "SELECT u.* FROM telegram_links l JOIN users u ON u.id=l.user_id WHERE l.telegram_id=? AND u.active=1 AND u.must_change_password=0",
      String(telegramId),
    );
    if (!u) fail("telegram_login_invalid", 401);
    const token = randomBytes(32).toString("base64url");
    this.c.tx(() => {
      this.c.run(
        "DELETE FROM telegram_login_tokens WHERE user_id=? OR expires_at<?",
        u.id,
        this.c.stamp(),
      );
      this.c.run(
        "INSERT INTO telegram_login_tokens(token_hash,user_id,expires_at) VALUES(?,?,?)",
        digest(token),
        u.id,
        new Date(+this.c.now() + 5 * 60000).toISOString(),
      );
    });
    return token;
  }
  consumeLogin(token) {
    if (
      !this.token ||
      !this.publicUrl ||
      typeof token !== "string" ||
      token.length > 100
    )
      fail("telegram_login_invalid", 401);
    return this.c.tx(() => {
      const row = this.c.get(
        "SELECT t.token_hash,u.* FROM telegram_login_tokens t JOIN users u ON u.id=t.user_id JOIN telegram_links l ON l.user_id=u.id WHERE t.token_hash=? AND t.used_at IS NULL AND t.expires_at>? AND u.active=1 AND u.must_change_password=0",
        digest(token),
        this.c.stamp(),
      );
      if (!row) fail("telegram_login_invalid", 401);
      this.c.run(
        "UPDATE telegram_login_tokens SET used_at=? WHERE token_hash=?",
        this.c.stamp(),
        row.token_hash,
      );
      return row;
    });
  }
  unlink(actor) {
    this.c.tx(() => {
      this.c.run("DELETE FROM telegram_links WHERE user_id=?", actor.id);
      this.c.run("DELETE FROM telegram_link_codes WHERE user_id=?", actor.id);
      this.c.run("DELETE FROM telegram_login_tokens WHERE user_id=?", actor.id);
      this.c.run(
        "DELETE FROM sessions WHERE token IN (SELECT token FROM telegram_sessions WHERE user_id=?)",
        actor.id,
      );
      this.c.audit(
        this.c.get("SELECT id,name,role FROM users WHERE id=?", actor.id),
        "telegram.unlink",
        actor.id,
      );
    });
    return { ok: true };
  }
  async call(method, payload) {
    if (!this.token) fail("telegram_not_configured", 409);
    const response = await this.fetcher(
      "https://api.telegram.org/bot" + this.token + "/" + method,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
        signal: this.abort
          ? AbortSignal.any([this.abort.signal, AbortSignal.timeout(25000)])
          : AbortSignal.timeout(25000),
      },
    );
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error("telegram_api_error");
    return data.result;
  }
  async handleUpdate(update) {
    const m = update.message;
    if (
      !m ||
      m.chat?.type !== "private" ||
      String(m.chat.id) !== String(m.from?.id)
    )
      return;
    const content = String(m.text || "").trim(),
      code = /^\/start(?:@\w+)?\s+([A-Za-z0-9_-]+)$/.exec(content)?.[1];
    if (!/^\/(?:start|login)(?:@\w+)?(?:\s|$)/.test(content)) return;
    try {
      if (code) this.bind(code, String(m.from.id), String(m.chat.id));
      const linked = this.c.get(
        "SELECT u.id,u.name FROM telegram_links l JOIN users u ON u.id=l.user_id WHERE l.telegram_id=? AND u.active=1",
        String(m.from.id),
      );
      if (!linked)
        return this.call("sendMessage", {
          chat_id: m.chat.id,
          text: "DiHome hisobingizda Mening hisobim → Telegram hisobini ulash tugmasidan bir martalik kod oling.",
        });
      if (!this.publicUrl)
        return this.call("sendMessage", {
          chat_id: m.chat.id,
          text: "DiHome hisobingiz ulandi. Telegramdan kirish uchun administrator himoyalangan sayt manzilini sozlashi kerak.",
        });
      const token = this.createLoginToken(String(m.from.id));
      await this.call("sendMessage", {
        chat_id: m.chat.id,
        text: "DiHome: o‘z hisobingizga kirish. Havola 5 daqiqa amal qiladi va bir marta ishlatiladi.",
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "DiHome tizimiga kirish",
                url:
                  this.publicUrl +
                  "/telegram-login?token=" +
                  encodeURIComponent(token),
              },
            ],
          ],
        },
      });
    } catch (error) {
      if (
        [
          "telegram_link_invalid",
          "telegram_login_invalid",
          "telegram_already_linked",
          "password_change_required",
        ].includes(error.code)
      )
        await this.call("sendMessage", {
          chat_id: m.chat.id,
          text: "Kod eskirgan, hisob boshqa xodimga ulangan yoki parolni almashtirish kerak. DiHome hisobingizdan yangi kod oling.",
        });
      else throw error;
    }
  }
  async deliverNotifications() {
    if (!this.token) return;
    const owners = this.c.all(
      "SELECT l.* FROM telegram_links l JOIN users u ON u.id=l.user_id WHERE u.role='admin' AND u.active=1",
    );
    if (!owners.length) return;
    const since = owners.map((o) => o.linked_at).sort()[0],
      rows = this.c.all(
        "SELECT * FROM crm_notifications WHERE telegram_sent_at IS NULL AND created_at>=? AND telegram_attempts<8 ORDER BY id LIMIT 10",
        since,
      );
    for (const row of rows) {
      try {
        if(row.kind==='cash_ai_review'){
          const details=JSON.parse(row.details);
          if(!details.telegram_enabled){this.c.run('UPDATE crm_notifications SET telegram_sent_at=? WHERE id=?',this.c.stamp(),row.id);continue;}
          const time=new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'medium'}).format(new Date(details.occurred_at));
          for(const owner of owners)await this.call('sendMessage',{chat_id:owner.chat_id,text:'DIHOME — AI KASSA NAZORATI\nKamera ID: '+details.camera_id+'\nVaqt: '+time+' (Toshkent)\nUstuvorlik: '+details.priority+'\nCRM: '+(details.correlation==='nearby_record'?'Yaqin vaqtda yozuv bor; aynan shu hodisaga tegishliligi tasdiqlanmagan.':'Yaqin vaqtda mos turdagi to‘lov yozuvi topilmadi.')+'\nOwner tekshiruvi talab qilinadi. CRMdagi Kamera nazorati bo‘limini oching.'});
          this.c.run('UPDATE crm_notifications SET telegram_sent_at=?,telegram_attempts=telegram_attempts+1 WHERE id=?',this.c.stamp(),row.id);continue;
        }
        const cameraNotice=['camera_review','camera_offline'].includes(row.kind);
        const cameraTime=cameraNotice?JSON.parse(row.details).occurred_at:null;
        const cameraText=cameraTime&&Number.isFinite(Date.parse(cameraTime))?' · '+new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'medium'}).format(new Date(cameraTime))+' (Toshkent)':'';
        for (const owner of owners)
          await this.call("sendMessage", {
            chat_id: owner.chat_id,
            text:
              "DiHome: " +
              translate("notice." + row.kind, "uz-Latn") +
              cameraText + (cameraNotice?'. Kamera nazorati bo‘limida tekshiring.':". Tafsilotlarni tizimdagi Xabarnomalar bo‘limidan ko‘ring."),
            ...(this.publicUrl
              ? {
                  reply_markup: {
                    inline_keyboard: [
                      [
                        {
                          text: "Tizimni ochish",
                          url: this.publicUrl + (cameraNotice?'/#camera':"/#notifications"),
                        },
                      ],
                    ],
                  },
                }
              : {}),
          });
        this.c.run(
          "UPDATE crm_notifications SET telegram_sent_at=?,telegram_attempts=telegram_attempts+1,telegram_error=? WHERE id=?",
          this.c.stamp(),
          "",
          row.id,
        );
      } catch {
        this.c.run(
          "UPDATE crm_notifications SET telegram_attempts=telegram_attempts+1,telegram_error=? WHERE id=?",
          "delivery_failed",
          row.id,
        );
      }
    }
  }
  start() {
    if (!this.token || this.running) return;
    this.running = true;
    const loop = async () => {
      while (this.running) {
        this.abort = new AbortController();
        try {
          if (!this.botUsername) {
            const me = await this.call("getMe", {});
            this.botUsername = me.username || "";
          }
          const offset = Number(
            this.c.get(
              "SELECT value FROM settings WHERE key='telegram_update_offset'",
            )?.value || 0,
          );
          const updates = await this.call("getUpdates", {
            offset,
            timeout: 20,
            allowed_updates: ["message"],
          });
          for (const update of Array.isArray(updates) ? updates : []) {
            await this.handleUpdate(update);
            this.c.run(
              "INSERT INTO settings VALUES('telegram_update_offset',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
              String(update.update_id + 1),
            );
          }
          await this.deliverNotifications();
        } catch {
          if (this.running)
            await new Promise((r) => {
              this.retryTimer = setTimeout(r, 5000);
            });
        }
      }
    };
    void loop();
  }
  stop() {
    this.running = false;
    this.abort?.abort();
    clearTimeout(this.retryTimer);
  }
}
