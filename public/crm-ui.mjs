import {cameraDashboardMarkup} from './camera-ui.mjs';
export function createCrmUI(ctx) {
  const {
    t,
    esc,
    icon,
    button,
    table,
    field,
    openForm,
    api,
    refresh,
    toast,
    dialog,
    money,
    dateText,
    timeText,
    person,
    metric,
  } = ctx;
  const state = () => ctx.state(),
    role = (...r) => r.includes(state()?.user.role),
    locale = () => ctx.locale();
  let listFilter = "all",
    visitDoctor = "",
    visitStatus = "all",
    tariffDoctor = "",
    tariffData = null,
    tariffLoading = false,
    reportData = null,
    reportDoctor = "",
    reportFrom = "",
    reportTo = "";
  const dayOf = (v) =>
    new Date(Date.parse(v) + 5 * 3600000).toISOString().slice(0, 10);
  const status = (s) =>
    `<span class="pill ${s === "voided" ? "rose" : s === "completed" ? "green" : "amber"}">${esc(t(s))}</span>`;
  const exportLink = (type, label = "export_excel", extra = "") =>
    `<a class="btn secondary" href="/api/crm/export?type=${type}&lang=${encodeURIComponent(locale())}${extra}">${icon("download")}${esc(t(label))}</a>`;
  const data = () => state().crm || { visits: [], followups: [] };
  const overdue = () => data().followups.filter((f) => f.overdue);
  const debt = () =>
    state().patients?.reduce((n, p) => n + (p.account?.debt || 0), 0) || 0;
  const ownTitle = () =>
    t(role("doctor") ? "doctor_workspace" : role("cashier", "reception") ? "counter_workspace" : "owner_workspace");
  function followupRows(rows, compact = false) {
    return rows.map(
      (f) =>
        `<tr><td>${person(f.patient_name, f.phone, f.patient_id)}</td>${!role("doctor") ? `<td>${esc(f.doctor_name)}</td>` : ""}<td><span class="due-badge ${f.overdue ? "late" : ""}">${dateText(f.due_date)}</span>${f.overdue ? `<small class="cell-small negative">${Math.floor((Date.parse(state().today) - Date.parse(f.due_date)) / 86400000)} ${esc(t("days_overdue"))}</small>` : ""}</td><td><div class="row-actions">${!compact ? button("record_visit", "return-visit", f.id, "table-btn", "plus") : ""}${button("reschedule", "followup-edit", f.id, "table-btn", "calendar")}${!compact ? button("dismiss_reminder", "followup-dismiss", f.id, "table-btn") : ""}</div></td></tr>`,
    );
  }
  function trend(report) {
    const last = Array.from({ length: 7 }, (_, i) =>
        new Date(Date.parse(state().today) - (6 - i) * 86400000)
          .toISOString()
          .slice(0, 10),
      ),
      days = last.map((day) => ({
        day,
        amount: report?.daily.find((d) => d.day === day)?.amount || 0,
      })),
      max = Math.max(1, ...days.map((d) => Math.abs(d.amount)));
    return `<div class="crm-trend">${days.map((d) => `<div class="trend-column"><span class="trend-value">${money(d.amount)}</span><div class="trend-track"><svg viewBox="0 0 52 100" preserveAspectRatio="none" aria-hidden="true"><rect class="${d.amount < 0 ? "negative-bar" : ""}" x="0" y="${100 - Math.max(d.amount ? 3 : 0, (100 * Math.abs(d.amount)) / max)}" width="52" height="${Math.max(d.amount ? 3 : 0, (100 * Math.abs(d.amount)) / max)}" rx="3"/></svg></div><small>${dateText(d.day).split(",")[0]}</small></div>`).join("")}</div>`;
  }
  function performance(rows) {
    return table(
      ["doctor", "visit_count", "billed", "assigned_received"],
      rows.map(
        (d) =>
          `<tr><td>${person(d.name, d.department_code ? t("department." + d.department_code) : "", null)}</td><td>${d.visits}</td><td>${money(d.billed)}</td><td class="positive">${money(d.received - d.refunded)}</td></tr>`,
      ),
    );
  }
  function dashboardView() {
    if (
      !state().crm ||
      !role("admin", "manager", "reception", "doctor", "cashier")
    )
      return ctx.legacyDashboard();
    const s = state(),
      c = data(),
      today = s.appointments.filter(
        (a) => dayOf(a.start_at) === s.today && a.status === "waiting",
      ),
      r = c.report,
      m = c.month_report;
    const heading = t("hello_name", { name: s.user.name }),
      newAction = role("admin", "manager", "reception", "cashier", "doctor")
        ? button("quick_entry", "quick-visit", "", "primary", "plus")
        : button("take_payment", "new-payment", "", "primary", "wallet");
    return `<section class="crm-intro"><div><span class="section-eyebrow">DiHome Medical Hospital</span><h2>${esc(heading)}</h2><p>${esc(t(role("doctor") ? "own_overview" : "clinic_overview"))}</p></div>${newAction}</section>${role('admin')?cameraDashboardMarkup(s.camera_summary,esc):''}<section class="metrics">${r ? metric("today_received", money(r.received), "wallet", "green") : metric("patients_today", today.length, "calendar")}${m ? metric("monthly_received", money(m.received), "chart", "blue") : metric("total_patients", s.patients.length, "users", "blue")}${metric(role("doctor") ? "own_patient_debt" : "patient_debt", money(debt()), "expense", "rose")}${metric(role("doctor") ? "my_patients" : "total_patients", s.patients.length, "users", "purple")}</section>
   <div class="crm-dashboard-grid"><section class="panel"><div class="panel-heading"><div><h2>${esc(t("expected_today"))}</h2><span class="muted small">${dateText(s.today)}</span></div><span class="count-badge">${today.length}</span></div>${table(
     ["time", "patient", "doctor", "actions"],
     today
       .slice(0, 8)
       .map(
         (a) =>
           `<tr><td>${timeText(a.start_at)}</td><td>${person(a.patient_name, a.chart_number, a.patient_id)}</td><td>${esc(a.doctor_name)}</td><td>${role("doctor", "admin", "manager", "reception", "cashier") ? role("doctor") ? button("examination", "visit-note", a.id, "table-btn") : data().visits.some(v=>v.appointment_id===a.id) ? button("open", "open-crm-visit", data().visits.find(v=>v.appointment_id===a.id).id, "table-btn") : button("record_visit", "record-appointment", a.id, "table-btn") : ""}</td></tr>`,
       ),
   )}</section><section class="panel"><div class="panel-heading"><div><h2>${esc(t("missed_returns"))}</h2><span class="muted small">${esc(t("missed_returns_hint"))}</span></div><a href="#followups" class="count-badge">${overdue().length}</a></div>${table(["patient", ...(!role("doctor") ? ["doctor"] : []), "next_visit", "actions"], followupRows(overdue().slice(0, 6), true))}</section>
   ${r ? `<section class="panel"><div class="panel-heading"><h2>${esc(t("seven_day_income"))}</h2><span class="muted small">${esc(t("net_received"))}</span></div>${trend(c.week_report)}</section><section class="panel"><div class="panel-heading"><h2>${esc(t(role("doctor") ? "my_performance" : "doctor_performance"))}</h2><a class="subtle-link" href="#reports">${esc(t("view_all"))}</a></div>${performance(m.performance)}${m.unattributed_received ? `<p class="info-note">${esc(t("unattributed_payments"))}: ${money(m.unattributed_received)}</p>` : ""}</section>` : ""}</div>
   <section class="panel"><div class="panel-heading"><h2>${esc(t("recent_visits"))}</h2><a class="subtle-link" href="#visits">${esc(t("view_all"))}</a></div>${visitTable(c.visits.slice(0, 6))}</section>`;
  }
  function patientView() {
    const s = state(),
      follows = data().followups,
      filtered = s.patients
        .filter((p) =>
          `${p.name} ${p.phone} ${p.chart_number}`
            .toLowerCase()
            .includes(ctx.query().toLowerCase()),
        )
        .filter((p) =>
          listFilter === "debt"
            ? (p.account?.debt || 0) > 0
            : listFilter === "missed"
              ? follows.some((f) => f.patient_id === p.id && f.overdue)
              : listFilter === "upcoming"
                ? follows.some((f) => f.patient_id === p.id && !f.overdue)
                : true,
        );
    return `<section class="panel"><div class="panel-heading"><div><h2>${esc(t(role("doctor") ? "my_patients" : "nav.patients"))} <span class="count-badge">${filtered.length}</span></h2></div><div class="row-actions">${role("admin", "manager", "doctor") ? exportLink("patients") : ""}${role("admin", "manager", "reception", "cashier", "doctor") ? button("quick_entry", "quick-visit", "", "primary", "plus") : ""}</div></div><div class="crm-tabs" role="group" aria-label="${esc(t("patient_filter"))}">${["all", "debt", "upcoming", "missed"].map((k) => `<button class="filter-chip ${listFilter === k ? "selected" : ""}" data-action="patient-filter" data-id="${k}">${esc(t(k === "debt" ? "debtors" : k === "missed" ? "missed_returns" : k === "upcoming" ? "upcoming_returns" : "all"))}</button>`).join("")}</div>${table(
      [
        "patient",
        "phone",
        "visit_count",
        "next_visit",
        ...(s.patients.some((p) => p.account)
          ? ["billed", "received", "debt"]
          : []),
        "actions",
      ],
      filtered.map((p) => {
        const next = follows
            .filter((f) => f.patient_id === p.id)
            .sort((a, b) => a.due_date.localeCompare(b.due_date))[0],
          count = s.appointments.filter(
            (a) => a.patient_id === p.id && a.status === "completed",
          ).length;
        return `<tr><td>${person(p.name, p.chart_number, p.id)}</td><td>${esc(p.phone || "—")}</td><td>${count}</td><td>${next ? `<span class="due-badge ${next.overdue ? "late" : ""}">${dateText(next.due_date)}</span>` : "—"}</td>${p.account ? `<td>${money(p.account.charges)}</td><td>${money(p.account.paid)}</td><td class="${p.account.debt ? "negative" : ""}">${money(p.account.debt)}</td>` : ""}<td>${button("open", "open-patient", p.id, "table-btn", "chevron")}</td></tr>`;
      }),
    )}</section>`;
  }
  function visitTable(list) {
    return table(
      [
        "visit_number",
        "date",
        "patient",
        ...(!role("doctor") ? ["doctor"] : []),
        "total",
        "status",
        "actions",
      ],
      list.map(
        (v) =>
          `<tr><td><code>${esc(v.number)}</code></td><td>${dateText(v.visit_at)}<small class="cell-small">${timeText(v.visit_at)}</small></td><td>${person(v.patient_name, v.chart_number, v.patient_id)}</td>${!role("doctor") ? `<td>${esc(v.doctor_name)}</td>` : ""}<td>${money(v.total)}</td><td>${status(v.status)}</td><td>${button("open", "open-crm-visit", v.id, "table-btn", "chevron")}</td></tr>`,
      ),
    );
  }
  function visitsView() {
    const c = data(),
      list = c.visits.filter(
        (v) =>
          (!visitDoctor || v.doctor_id === Number(visitDoctor)) &&
          (visitStatus === "all" || v.status === visitStatus) &&
          `${v.patient_name} ${v.number} ${v.chart_number}`
            .toLowerCase()
            .includes(ctx.query().toLowerCase()),
      );
    return `<section class="panel"><div class="panel-heading"><h2>${esc(t(role("doctor") ? "my_visits" : "nav.visits"))} <span class="count-badge">${list.length}</span></h2><div class="row-actions">${exportLink("visits")}${role("admin", "manager", "reception", "cashier", "doctor") ? button("quick_entry", "quick-visit", "", "primary", "plus") : ""}</div></div><div class="crm-toolbar">${!role("doctor") ? field("visit_doctor", "doctor", "select", { required: false, value: visitDoctor, options: state().doctors.map((d) => [d.id, d.name]) }) : ""}${field("visit_status", "status", "select", { value: visitStatus, options: ["all", "waiting", "in_progress", "completed", "voided"].map((k) => [k, t(k)]) })}</div>${visitTable(list)}</section>`;
  }
  function followupsView() {
    const list = data().followups;
    return `<section class="metrics three">${metric("missed_returns", list.filter((f) => f.overdue).length, "calendar", "rose")}${metric("expected_today", list.filter((f) => f.due_date === state().today).length, "users", "blue")}${metric("upcoming_returns", list.filter((f) => f.due_date > state().today).length, "calendar", "green")}</section><section class="panel"><div class="panel-heading"><h2>${esc(t("nav.followups"))}</h2>${exportLink("followups")}</div><p class="info-note">${esc(t("followup_hint"))}</p>${table(["patient", ...(!role("doctor") ? ["doctor"] : []), "next_visit", "actions"], followupRows(list))}</section>`;
  }
  function reportsView() {
    const r = reportData || data().month_report;
    if (!r) return "";
    reportFrom ||= r.from;
    reportTo ||= r.to;
    return `<section class="panel"><form id="crm-report-form" class="crm-report-filter">${field("from", "from", "date", { value: reportFrom })}${field("to", "to", "date", { value: reportTo })}${!role("doctor") ? field("doctor_id", "doctor", "select", { required: false, value: reportDoctor, options: state().doctors.map((d) => [d.id, d.name]) }) : ""}<button type="submit" class="btn primary">${esc(t("apply"))}</button>${exportLink("report", "export_excel", `&from=${reportFrom}&to=${reportTo}${reportDoctor ? "&doctor_id=" + reportDoctor : ""}`)}</form><div class="crm-tabs">${["today", "seven_days", "this_month", "last_month", "all_time"].map((k) => button(k, "crm-period", k, "table-btn")).join("")}</div></section><section class="metrics">${metric("received", money(r.received), "wallet")}${metric("refunded", money(r.refunded), "history", "rose")}${metric("net_received", money(r.net_received), "chart", "blue")}${metric("billed", money(r.billed), "doctor", "purple")}</section><section class="panel"><div class="panel-heading"><h2>${esc(t(role("doctor") ? "my_performance" : "doctor_performance"))}</h2><span class="muted small">${dateText(r.from)} — ${dateText(r.to)}</span></div>${performance(r.performance)}<p class="info-note">${esc(t("performance_hint"))}${r.unattributed_received ? ` ${esc(t("unattributed_payments"))}: ${money(r.unattributed_received)}.` : ""}</p></section><div class="crm-dashboard-grid"><section class="panel"><div class="panel-heading"><h2>${esc(t("method"))}</h2></div><div class="finance-lines">${r.by_method.map((m) => `<span>${esc(t(m.method === "transfer" ? "transfer_method" : m.method))}<strong>${money(m.amount)}</strong></span>`).join("")}</div></section>${state().report ? `<section class="panel"><div class="panel-heading"><h2>${esc(t("financial_overview"))}</h2><span class="muted small">${esc(t("today"))}</span></div><div class="finance-lines"><span>${esc(t("today_expenses"))}<strong>${money(state().report.expenses)}</strong></span><span>${esc(t("cash_flow"))}<strong>${money(state().report.cash_flow)}</strong></span></div><p class="info-note">${esc(t("cash_flow_note"))}</p></section>` : ""}</div><section class="panel"><div class="panel-heading"><h2>${esc(t("transactions"))}</h2></div>${table(
      ["date", "patient", "doctor", "kind", "method", "amount"],
      r.payments.map(
        (p) =>
          `<tr><td>${dateText(p.created_at)}</td><td>${person(p.patient_name, p.chart_number, p.patient_id)}</td><td>${esc(p.doctor_name || t("unassigned"))}</td><td>${esc(t(p.kind))}</td><td>${esc(t(p.method === "transfer" ? "transfer_method" : p.method))}</td><td class="${p.kind === "refund" ? "negative" : "positive"}">${p.kind === "refund" ? "−" : ""}${money(p.amount)}</td></tr>`,
      ),
    )}</section>`;
  }
  async function runReport(payload) {
    reportFrom = payload.from;
    reportTo = payload.to;
    reportDoctor = payload.doctor_id || "";
    reportData = await api("crm/report?" + new URLSearchParams(payload));
    ctx.renderMain();
  }
  function tariffsView() {
    const s = state();
    tariffDoctor ||= String(
      role("doctor") ? s.user.id : s.doctors[0]?.id || "",
    );
    const doctor = s.doctors.find((d) => String(d.id) === tariffDoctor);
    return `<section class="panel"><div class="panel-heading"><div><h2>${esc(t(role("doctor") ? "my_services" : "doctor_tariffs"))}</h2><p class="muted small">${esc(doctor?.name || "")}</p></div>${!role("doctor") ? field("tariff_doctor", "doctor", "select", { value: tariffDoctor, options: s.doctors.map((d) => [d.id, d.name]) }) : ""}</div><p class="info-note">${esc(t(role("doctor") ? "doctor_tariff_hint" : "tariff_owner_hint"))}</p>${
      tariffData && String(tariffData.doctor_id) === tariffDoctor
        ? `<form id="crm-tariff-form">${table(
            ["service", "kind", "clinic_price", "doctor_price", "enabled"],
            tariffData.services
              .filter((s) => !role("doctor") || s.enabled)
              .map(
                (item) =>
                  `<tr><td><strong>${esc(item.name)}</strong></td><td>${esc(t(item.kind === "laboratory" ? "lab_service" : item.kind))}</td><td>${money(item.base_price)}</td><td><label class="sr-only" for="tariff-price-${item.id}">${esc(item.name)} · ${esc(t("doctor_price"))}</label><input id="tariff-price-${item.id}" name="tariff_price_${item.id}" type="number" min="0" max="1000000000000" step="1" value="${item.price}" ${role("doctor") ? "readonly" : ""}></td><td><input type="checkbox" aria-label="${esc(item.name)}" data-tariff-service="${item.id}" ${item.enabled ? "checked" : ""} ${role("doctor") ? "disabled" : ""}></td></tr>`,
              ),
          )}${role("admin") ? `<div class="dialog-footer"><button type="submit" class="btn primary">${esc(t("save_tariffs"))}</button></div>` : ""}</form>`
        : `<p class="info-note">${esc(t("loading"))}</p>`
    }</section>`;
  }
  async function mount(page) {
    if (
      page === "tariffs" &&
      tariffDoctor &&
      (!tariffData || String(tariffData.doctor_id) !== tariffDoctor) &&
      !tariffLoading
    ) {
      tariffLoading = true;
      try {
        tariffData = await api("crm/tariffs?doctor_id=" + tariffDoctor);
        ctx.renderMain();
      } catch (e) {
        toast(e.message, true);
      } finally {
        tariffLoading = false;
      }
    }
  }
  async function quickVisit(
    patientId = "",
    appointmentId = "",
    preferredDoctor = "",
  ) {
    const s = state(),
      a = appointmentId
        ? s.appointments.find((a) => a.id === Number(appointmentId))
        : null,
      chosen = role("doctor")
        ? s.user.id
        : a?.doctor_id ||
          preferredDoctor ||
          s.appointments.find((a) => a.patient_id === Number(patientId))
            ?.doctor_id ||
          s.doctors[0]?.id;
    if (!chosen) return toast(t("err.doctor_not_found"), true);
    let catalog = await api(
        "crm/tariffs?doctor_id=" +
          chosen +
          (a ? "&appointment_id=" + a.id : ""),
      ),
      saved;
    const key = crypto.randomUUID(),
      mode = patientId || a ? "existing" : "new",
      pid = patientId || a?.patient_id || "",
      when = a
        ? new Date(Date.parse(a.start_at) + 5 * 3600000)
            .toISOString()
            .slice(0, 16)
        : state().today +
          "T" +
          new Date(Date.now() + 5 * 3600000).toISOString().slice(11, 16);
    const unified = role("cashier");
    const paymentFields = role("admin", "manager", "cashier")
      ? `<section class="full quick-payment"><h3>${esc(t("payment_now"))}</h3>${field("payment_amount", "visit_paid_amount", "number", { required: false, value: 0, min: 0, max: 1000000000000, step: 1, readonly: unified })}${field("payment_method", "method", "select", { options: ["cash", "card", "transfer"].map((k) => [k, t(k === "transfer" ? "transfer_method" : k)]) })}<p class="full quick-payment-hint">${esc(t(unified ? "counter_full_hint" : "visit_payment_hint"))}</p></section>`
      : `<section class="full quick-payment quick-payment-readonly"><h3>${esc(t("payment_now"))}</h3><p class="quick-payment-hint">${esc(t("visit_cashier_hint"))}</p></section>`;
    const paymentSummary = `<div class="full quick-totals" aria-live="polite"><span>${esc(t("service_total"))}<strong id="quick-total">0 UZS</strong></span><span>${esc(t("visit_paid_preview"))}<strong id="quick-paid">0 UZS</strong></span><span>${esc(t("visit_balance_preview"))}<strong id="quick-balance">0 UZS</strong></span><span id="quick-credit-row" hidden>${esc(t("visit_credit_preview"))}<strong id="quick-credit">0 UZS</strong></span></div>`;
    openForm(
      "quick_entry",
      `<div class="full quick-patient-mode" role="group" aria-label="${esc(t("patient_mode"))}"><button type="button" class="filter-chip ${mode === "new" ? "selected" : ""}" data-quick-mode="new">${esc(t("new_patient"))}</button><button type="button" class="filter-chip ${mode === "existing" ? "selected" : ""}" data-quick-mode="existing">${esc(t("existing_patient"))}</button></div><div class="full quick-existing" ${mode === "new" ? "hidden" : ""}>${field("patient_id", "patient", "select", { value: pid, options: s.patients.map((p) => [p.id, `${p.name} · ${p.chart_number}`]) })}</div><section class="full quick-new" ${mode === "existing" ? "hidden" : ""}><div class="quick-patient-grid">${field("patient_name", "name")}${field("patient_phone", "phone", "tel", { required: false })}${field("patient_birth", "birth_date", "date", { required: false, max: s.today })}${field("patient_sex", "sex", "select", { options: ["other", "male", "female"].map((k) => [k, t(k)]) })}</div></section>${!role("doctor") ? field("doctor_id", "doctor", "select", { value: chosen, options: s.doctors.map((d) => [d.id, d.name]) }) : `<input name="doctor_id" type="hidden" value="${chosen}"><div class="form-info"><strong>${esc(s.user.name)}</strong></div>`}${field("visit_at", "visit_datetime", "datetime-local", { value: when, max: s.today + "T23:59" })}<section class="full quick-services"><div class="section-title"><h3>${esc(t("select_services"))}</h3><input class="service-search" aria-label="${esc(t("service_search"))}" placeholder="${esc(t("service_search"))}"></div><div id="quick-service-list"></div></section>${paymentFields}${paymentSummary}<section class="full quick-next"><h3>${esc(t("next_visit"))}</h3>${field("next_visit_date", "next_visit", "date", { required: false })}<div class="row-actions">${[7, 14, 15, 30].map((d) => `<button type="button" class="btn table-btn" data-next-days="${d}">${d} ${esc(t("days"))}</button>`).join("")}</div></section>${field("notes", "visit_note", "textarea", { required: false })}`,
      async (formData, form) => {
        const items = [
          ...form.querySelectorAll("[data-quick-service]:checked"),
        ].map((input) => ({
          service_id: Number(input.dataset.quickService),
          quantity: Number(
            form.querySelector(
              `[data-quantity="${input.dataset.quickService}"]`,
            ).value,
          ),
        }));
        const payload = {
          doctor_id: Number(formData.doctor_id),
          visit_at: formData.visit_at,
          items,
          request_id: key,
          notes: formData.notes,
          next_visit_date: formData.next_visit_date || undefined,
          ...(a ? { appointment_id: a.id } : {}),
        };
        if (form.dataset.patientMode === "new")
          payload.patient = {
            name: formData.patient_name,
            phone: formData.patient_phone,
            birth_date: formData.patient_birth,
            sex: formData.patient_sex,
          };
        else payload.patient_id = Number(formData.patient_id);
        if (Number(formData.payment_amount) > 0)
          payload.payment = {
            amount: Number(formData.payment_amount),
            method: formData.payment_method,
          };
        saved = await api("crm/visits", payload);
      },
      {
        wide: true,
        className: "visit-form",
        submit: unified ? "counter_save" : "save",
        afterSave: () => unified && saved.payment ? ctx.showReceipt(saved.payment.id) : openVisit(saved.id),
      },
    );
    const form = dialog.querySelector("form");
    form.dataset.patientMode = mode;
    function toggleMode(next) {
      form.dataset.patientMode = next;
      form.querySelector(".quick-new").hidden = next !== "new";
      form.querySelector(".quick-existing").hidden = next !== "existing";
      for (const e of form.querySelectorAll(
        ".quick-new input,.quick-new select",
      ))
        e.disabled = next !== "new";
      for (const e of form.querySelectorAll(
        ".quick-existing input,.quick-existing select",
      ))
        e.disabled = next !== "existing";
      for (const b of form.querySelectorAll("[data-quick-mode]"))
        b.classList.toggle("selected", b.dataset.quickMode === next);
    }
    function sum() {
      let total = 0;
      for (const input of form.querySelectorAll(
        "[data-quick-service]:checked",
      )) {
        const item = catalog.services.find(
          (s) => s.id === Number(input.dataset.quickService),
        );
        total +=
          item.price *
          Number(form.querySelector(`[data-quantity="${item.id}"]`).value || 1);
      }
      const existing = form.dataset.patientMode === "existing" ? s.patients.find(p=>p.id===Number(form.querySelector("[name=patient_id]").value)) : null;
      const account = existing?.account || {debt:0,credit:0};
      const due = unified ? Math.max(0, total - (catalog.locked_service?.unit_price || 0) + account.debt - account.credit) : total;
      if (unified) form.querySelector("[name=payment_amount]").value = due;
      const paid = Number(form.querySelector("[name=payment_amount]")?.value || 0);
      form.querySelector("#quick-total").textContent = money(total);
      form.querySelector("#quick-paid").textContent = money(paid);
      form.querySelector("#quick-balance").textContent = money(
        Math.max(0, due - paid),
      );
      form.querySelector("#quick-credit").textContent = money(
        Math.max(0, paid - due),
      );
      form.querySelector("#quick-credit-row").hidden = paid <= due;
    }
    function serviceRows() {
      const locked = catalog.locked_service;
      for (const item of catalog.services)
        if (locked?.service_id === item.id) {
          item.price = locked.unit_price;
          item.enabled = true;
        }
      form.querySelector("#quick-service-list").innerHTML =
        catalog.services
          .filter((s) => s.enabled)
          .sort(
            (a, b) =>
              ["consultation", "procedure", "laboratory", "diagnostic"].indexOf(
                a.kind,
              ) -
                [
                  "consultation",
                  "procedure",
                  "laboratory",
                  "diagnostic",
                ].indexOf(b.kind) || a.name.localeCompare(b.name),
          )
          .map(
            (item) =>
              `<label class="crm-service-line" data-search-name="${esc(item.name.toLowerCase())}"><input type="checkbox" data-quick-service="${item.id}" ${locked?.service_id === item.id ? "checked disabled" : ""}><span><strong>${esc(item.name)}</strong><small>${esc(t(item.kind === "laboratory" ? "lab_service" : item.kind))}${locked?.service_id === item.id ? " · " + esc(t("already_charged")) : ""}</small></span><strong>${money(item.price)}</strong><span><input type="number" aria-label="${esc(item.name)} · ${esc(t("quantity"))}" data-quantity="${item.id}" value="1" min="1" max="100" step="1" ${locked?.service_id === item.id || ["laboratory", "diagnostic"].includes(item.kind) ? "readonly" : ""}></span></label>`,
          )
          .join("") ||
        `<p class="info-note">${esc(t("no_doctor_services"))}</p>`;
      sum();
    }
    toggleMode(mode);
    serviceRows();
    form.addEventListener("input", (event) => {
      if (event.target.matches("[data-quantity],[name=payment_amount]")) sum();
      if (event.target.matches(".service-search"))
        for (const row of form.querySelectorAll(".crm-service-line"))
          row.hidden = !row.dataset.searchName.includes(
            event.target.value.toLowerCase(),
          );
    });
    form.addEventListener("change", async (event) => {
      if (event.target.matches("[data-quick-service],[name=patient_id]")) sum();
      if (event.target.name === "doctor_id") {
        catalog = await api("crm/tariffs?doctor_id=" + event.target.value);
        serviceRows();
      }
    });
    form.addEventListener("click", (event) => {
      const modeButton = event.target.closest("[data-quick-mode]");
      if (modeButton && !a) { toggleMode(modeButton.dataset.quickMode); sum(); }
      const next = event.target.closest("[data-next-days]");
      if (next) {
        const on = form.querySelector("[name=visit_at]").value.slice(0, 10);
        form.querySelector("[name=next_visit_date]").value = new Date(
          Date.parse(on) + Number(next.dataset.nextDays) * 86400000,
        )
          .toISOString()
          .slice(0, 10);
      }
    });
  }
  async function openVisit(id) {
    const v = await api("crm/visits/" + id);
    dialog.className = "wide";
    dialog.innerHTML = `<div class="dialog-heading"><div><span class="section-eyebrow">${esc(v.number)}</span><h2 id="dialog-title">${esc(t("visit_details"))}</h2></div><button class="icon-btn" data-action="close-dialog" aria-label="${esc(t("close"))}">${icon("close")}</button></div><div class="patient-detail"><div class="form-info">${person(v.patient_name, v.chart_number, v.patient_id)}<div><strong>${esc(v.doctor_name)}</strong><small>${dateText(v.visit_at)} ${timeText(v.visit_at)}</small></div>${status(v.status)}</div>${table(
      ["service", "quantity", "unit_cost", "total"],
      v.items.map(
        (i) =>
          `<tr><td>${esc(i.service_name)}${i.order_id ? `<small class="cell-small">${esc(t("orders"))} #${i.order_id}</small>` : ""}</td><td>${i.quantity}</td><td>${money(i.unit_price)}</td><td class="${i.voided ? "negative" : ""}">${money(i.amount)}</td></tr>`,
      ),
    )}<section class="account-summary"><div><span>${esc(t("service_total"))}</span><strong>${money(v.total)}</strong></div><div><span>${esc(t("payment_now"))}</span><strong>${money(v.payment?.amount || 0)}</strong></div><div><span>${esc(t("next_visit"))}</span><strong>${v.followup ? dateText(v.followup.due_date) : "—"}</strong></div></section>${v.notes ? `<h3>${esc(t("visit_note"))}</h3><p class="document-prose">${esc(v.notes)}</p>` : ""}${v.void_reason ? `<p class="info-note negative">${esc(v.void_reason)}</p>` : ""}<div class="clinical-actions">${v.payment && role("admin", "manager", "cashier") ? button("receipt_title", "receipt", v.payment.id, "primary", "print") : ""}${button("patient_card", "open-patient", v.patient_id, "secondary", "users")}${role("admin") && v.status !== "voided" ? button("void_visit", "void-crm-visit", v.id, "secondary danger-text") : ""}</div></div>`;
    if (!dialog.open) dialog.showModal();
  }
  function patientSection(detail) {
    const rows = data().visits.filter(
      (v) => v.patient_id === detail.patient.id,
    );
    return `<section class="crm-patient-section"><div class="section-title"><h3>${esc(t("nav.visits"))}</h3>${role("admin", "manager", "reception", "cashier", "doctor") ? button("quick_entry", "quick-visit", detail.patient.id, "secondary", "plus") : ""}</div>${visitTable(rows)}</section>`;
  }
  function notificationView() {
    const rows = data().notifications || [];
    return `<section class="panel"><div class="panel-heading"><h2>${esc(t("owner_notifications"))}</h2>${button("mark_all_read", "notifications-read", "", "secondary", "check")}</div>${table(
      ["date", "kind", "details", "status"],
      rows.map(
        (n) =>
          `<tr><td>${dateText(n.created_at)} ${timeText(n.created_at)}</td><td>${esc(t("notice." + n.kind))}</td><td>${n.details.actor_name ? esc(n.details.actor_name) : ""}${n.details.visit_id ? button("open", "open-crm-visit", n.details.visit_id, "table-btn") : ""}${n.details.entity_id ? ` <code>#${esc(n.details.entity_id)}</code>` : ""}</td><td>${esc(t(n.read_at ? "read" : "unread"))}</td></tr>`,
      ),
    )}</section>`;
  }
  function accountView() {
    const u = state().user;
    return `<section class="panel account-panel"><div class="panel-heading"><div><h2>${esc(u.name)}</h2><p class="muted small">${esc(t(u.role))} · ${esc(u.username)}</p></div>${button("password_change", "password", "", "secondary", "shield")}</div><h3>Telegram</h3><p class="info-note">${esc(t(state().telegram?.configured ? "telegram_account_hint" : "telegram_not_configured"))}</p>${state().telegram?.configured ? button("link_telegram", "telegram-link", "", "primary") : ""}${state().telegram?.linked ? `<span class="pill green">${esc(t("telegram_linked"))}</span>${button("unlink_telegram", "telegram-unlink", "", "secondary")}` : ""}</section>`;
  }
  function integrationView() {
    const status = state().telegram || {};
    return `<section class="panel account-panel"><div class="panel-heading"><h2>Telegram</h2><span class="pill ${status.configured ? "green" : "amber"}">${esc(t(status.configured ? "integration_ready" : "integration_pending"))}</span></div><p class="info-note">${esc(t(status.configured ? "telegram_account_hint" : "telegram_setup_hint"))}</p><div class="finance-lines"><span>${esc(t("telegram_login"))}<strong>${esc(t(status.public_url_ready ? "ready" : "needs_https"))}</strong></span><span>${esc(t("owner_notifications"))}<strong>${esc(t(status.owner_linked ? "ready" : "needs_account_link"))}</strong></span></div><a class="btn secondary" href="#account">${esc(t("nav.account"))}</a></section>`;
  }
  async function handle(action, id) {
    if (action === "return-visit") {
      const f = data().followups.find((f) => f.id === Number(id));
      await quickVisit(f.patient_id, "", f.doctor_id);
      return true;
    }
    if (action === "quick-visit") {
      await quickVisit(id);
      return true;
    }
    if (action === "record-appointment") {
      const a = state().appointments.find((a) => a.id === Number(id));
      await quickVisit(a.patient_id, a.id);
      return true;
    }
    if (action === "open-crm-visit") {
      await openVisit(id);
      return true;
    }
    if (action === "patient-filter") {
      listFilter = id;
      ctx.renderMain();
      return true;
    }
    if (action === "void-crm-visit") {
      openForm("void_visit", field("reason", "reason", "textarea"), (d) =>
        api("crm/visits/void", { id: Number(id), reason: d.reason }),
      );
      return true;
    }
    if (action === "followup-edit" || action === "followup-dismiss") {
      const f = data().followups.find((f) => f.id === Number(id));
      openForm(
        action === "followup-edit" ? "reschedule" : "dismiss_reminder",
        (action === "followup-edit"
          ? field("due_date", "next_visit", "date", { value: f.due_date })
          : "") +
          field("note", "reason", "textarea", {
            value: f.note,
            required: action === "followup-dismiss",
          }),
        (d) =>
          api("crm/followups", {
            ...d,
            id: Number(id),
            status: action === "followup-dismiss" ? "dismissed" : "scheduled",
          }),
      );
      return true;
    }
    if (action === "notifications-read") {
      await api("crm/notifications/read", {});
      await refresh();
      return true;
    }
    if (action === "crm-period") {
      const today = state().today;
      let from = today,
        to = today;
      if (id === "seven_days")
        from = new Date(Date.parse(today) - 6 * 86400000)
          .toISOString()
          .slice(0, 10);
      if (id === "this_month") from = today.slice(0, 7) + "-01";
      if (id === "last_month") {
        const date = new Date(today.slice(0, 7) + "-01");
        date.setUTCDate(0);
        to = date.toISOString().slice(0, 10);
        from = to.slice(0, 7) + "-01";
      }
      if (id === "all_time") from = "2000-01-01";
      await runReport({
        from,
        to,
        ...(reportDoctor ? { doctor_id: reportDoctor } : {}),
      });
      return true;
    }
    if (action === "telegram-link") {
      const r = await api("telegram/link-code", {});
      dialog.className = "";
      dialog.innerHTML = `<div class="dialog-heading"><h2 id="dialog-title">${esc(t("link_telegram"))}</h2><button class="icon-btn" data-action="close-dialog" aria-label="${esc(t("close"))}">×</button></div><div class="patient-detail"><p>${esc(t("telegram_link_hint"))}</p><code class="link-code">/start ${esc(r.code)}</code>${r.bot_url ? `<p><a class="btn primary" target="_blank" rel="noopener" href="${esc(r.bot_url)}">${esc(t("open_telegram"))}</a></p>` : ""}<p class="info-note">${esc(t("code_expires"))}</p></div>`;
      if (!dialog.open) dialog.showModal();
      return true;
    }
    if (action === "telegram-unlink") {
      await api("telegram/unlink", {});
      await refresh();
      return true;
    }
    return false;
  }
  document.addEventListener("change", (event) => {
    if (!state()) return;
    if (event.target.name === "visit_doctor") {
      visitDoctor = event.target.value;
      ctx.renderMain();
    }
    if (event.target.name === "visit_status") {
      visitStatus = event.target.value;
      ctx.renderMain();
    }
    if (event.target.name === "tariff_doctor") {
      tariffDoctor = event.target.value;
      tariffData = null;
      ctx.renderMain();
    }
  });
  document.addEventListener("submit", async (event) => {
    if (!["crm-report-form", "crm-tariff-form"].includes(event.target.id))
      return;
    event.preventDefault();
    const form = event.target,
      submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    try {
      if (form.id === "crm-report-form")
        await runReport(Object.fromEntries(new FormData(form)));
      else {
        const services = [
          ...form.querySelectorAll("[data-tariff-service]"),
        ].map((i) => ({
          service_id: Number(i.dataset.tariffService),
          enabled: i.checked,
          price: Number(
            form.querySelector(`[name=tariff_price_${i.dataset.tariffService}]`)
              .value,
          ),
        }));
        await api("crm/tariffs", { doctor_id: Number(tariffDoctor), services });
        tariffData = null;
        await refresh();
        toast(t("saved"));
      }
    } catch (e) {
      toast(e.message, true);
      submit.disabled = false;
    }
  });
  return {
    dashboardView,
    patientView,
    visitsView,
    followupsView,
    reportsView,
    tariffsView,
    notificationView,
    accountView,
    integrationView,
    patientSection,
    handle,
    mount,
    ownTitle,
    invalidateReport: () => {
      reportData = null;
    },
  };
}
