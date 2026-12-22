import test from "node:test";
import assert from "node:assert/strict";
import { createCrmUI } from "../public/crm-ui.mjs";
import { translate } from "../public/i18n.mjs";
function harness(t, role) {
  const previous = globalThis.document;
  globalThis.document = { addEventListener() {} };
  t.after(() => {
    globalThis.document = previous;
  });
  const nodes = new Map(),
    listeners = {},
    selected = [],
    fields = [];
  let markup = "";
  const node = (selector) => {
    if (!nodes.has(selector))
      nodes.set(selector, {
        value: "0",
        textContent: "",
        hidden: false,
        classList: { toggle() {} },
      });
    return nodes.get(selector);
  };
  const form = {
    dataset: {},
    querySelector: node,
    querySelectorAll: (selector) =>
      selector === "[data-quick-service]:checked" ? selected : [],
    addEventListener: (name, fn) => (listeners[name] = fn),
  };
  const state = {
    user: { id: 3, name: "Demo", role },
    doctors: [{ id: 3, name: "Demo doctor" }],
    patients: [],
    appointments: [],
    today: "2026-12-22",
  };
  const ui = createCrmUI({
    t: (key) => translate(key, "uz-Latn"),
    esc: String,
    icon: () => "",
    button: () => "",
    table: () => "",
    field: (name, label) => {
      fields.push(name);
      return `<label>${translate(label, "uz-Latn")}<input name="${name}"></label>`;
    },
    openForm: (_title, html) => {
      markup = html;
    },
    api: async () => ({
      services: [
        {
          id: 1,
          name: "Demo consultation",
          price: 250000,
          enabled: true,
          kind: "consultation",
        },
      ],
    }),
    dialog: { querySelector: () => form },
    money: (value) => String(value),
    state: () => state,
    locale: () => "uz-Latn",
  });
  return {
    ui,
    node,
    fields,
    html: () => markup,
    select: () => selected.push({ dataset: { quickService: "1" } }),
    input: () => listeners.input({ target: { matches: () => true } }),
  };
}
test("front desk visit form explains where to pay and exposes a zero payment summary", async (t) => {
  const h = harness(t, "reception");
  await h.ui.handle("quick-visit", "");
  assert.ok(!h.fields.includes("payment_amount"));
  assert.match(h.html(), /To‘lovni kassir/);
  assert.match(h.html(), /id="quick-paid"/);
});
test("finance visit form labels the paid amount and updates payment debt and advance previews", async (t) => {
  const h = harness(t, "admin");
  await h.ui.handle("quick-visit", "");
  assert.ok(h.fields.includes("payment_amount"));
  assert.match(h.html(), /To‘langan summa, so‘m/);
  h.select();
  h.node('[data-quantity="1"]').value = "1";
  h.node("[name=payment_amount]").value = "100000";
  h.input();
  assert.equal(h.node("#quick-paid").textContent, "100000");
  assert.equal(h.node("#quick-balance").textContent, "150000");
  h.node("[name=payment_amount]").value = "300000";
  h.input();
  assert.equal(h.node("#quick-balance").textContent, "0");
  assert.equal(h.node("#quick-credit").textContent, "50000");
  assert.equal(h.node("#quick-credit-row").hidden, false);
});
test("doctor visit form shows payment guidance without adding cash permissions", async (t) => {
  const h = harness(t, "doctor");
  await h.ui.handle("quick-visit", "");
  assert.ok(!h.fields.includes("payment_amount"));
  assert.match(h.html(), /To‘lovni kassir/);
});

test("combined cashier form collects the full amount and prevents partial input", async t=>{
  const h=harness(t,"cashier"); await h.ui.handle("quick-visit","");
  assert.ok(h.fields.includes("payment_amount"));assert.match(h.html(),/Kassir \/ registrator/);
  h.select();h.node('[data-quantity="1"]').value="1";h.input();
  assert.equal(h.node('[name=payment_amount]').value,250000);
  assert.equal(h.node('#quick-balance').textContent,"0");
  h.node('[name=payment_amount]').value="1000";h.input();
  assert.equal(h.node('[name=payment_amount]').value,250000);
});
