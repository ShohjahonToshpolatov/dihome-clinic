export function createHelpUI({ api, t, esc }) {
  const host = document.createElement("div");
  host.id = "help-assistant";
  host.hidden = true;
  document.body.append(host);
  let identity = null,
    key = "",
    open = false,
    tab = "chat",
    manual = null,
    messages = [],
    loading = false,
    pending = false,
    error = "",
    revision = 0,
    request = 0;
  const safeRoute = (route) => (/^#[a-z]+$/.test(route) ? route : "#dashboard");
  const icon = (path) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${path}"/></svg>`;
  const closeIcon = () => icon("m6 6 12 12 M6 18 18 6");
  function article(a, details = false) {
    return `<${details ? "details" : "article"} class="help-article">${details ? `<summary>${esc(a.title)}</summary>` : `<h3>${esc(a.title)}</h3>`}<ol>${a.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol><a class="help-section-link" href="${safeRoute(a.route)}" data-help-route>${esc(t("help.open_section"))} →</a></${details ? "details" : "article"}>`;
  }
  function reply(r) {
    return `<p class="help-answer-intro">${esc(r.message)}</p>${r.reason === "provider_unavailable" || r.reason === "daily_limit" ? `<p class="help-fallback">${esc(t("help.fallback"))}</p>` : ""}${r.articles.map((a) => article(a)).join("")}${r.articles.length ? `<small class="help-source">${esc(t("help.source"))} · ${esc(r.mode === "ai" ? r.provider : t("help.guide_mode"))}</small>` : ""}`;
  }
  function suggestions() {
    const matching =
        manual?.articles.filter((a) => a.route === "#" + identity.page) || [],
      defaults = {
        cashier: ["cash-shift", "cash-payment", "cash-receipt"],
        doctor: ["doctor-note", "front-patient", "followups"],
        reception: ["front-patient", "front-booking", "front-payment"],
        kitchen: ["kitchen", "stock"],
        nurse: ["wards", "clinical-vitals", "stock"],
        laboratory: ["lab-work", "lab-result"],
        diagnostics: ["diagnostic-result"],
        admin: ["owner-staff", "owner-tariffs", "owner-backup"],
        manager: ["front-patient", "cash-payment", "finance-report"],
      };
    return [
      ...new Map(
        [
          ...matching,
          ...(defaults[identity.role] || [])
            .map((id) => manual?.articles.find((a) => a.id === id))
            .filter(Boolean),
        ].map((a) => [a.id, a]),
      ).values(),
    ].slice(0, 3);
  }
  function draw() {
    host.hidden = !identity;
    if (!identity) return;
    host.innerHTML = `<button type="button" class="help-launcher" data-help="toggle" aria-label="${esc(t("help.open"))}" aria-expanded="${open}" aria-controls="help-panel"><span class="help-launcher-mark">AI</span><span>${esc(t("help.title"))}</span></button>${
      open
        ? `<section id="help-panel" class="help-panel" role="dialog" aria-label="${esc(t("help.title"))}"><header class="help-heading"><span class="help-avatar">AI</span><div><h2>${esc(t("help.title"))}</h2><p>${esc(t(identity.role))} · ${esc(t("help.scope"))}</p></div><button type="button" class="help-icon-button" data-help="close" aria-label="${esc(t("help.close"))}">${closeIcon()}</button></header><div class="help-mode"><span class="help-mode-dot ${manual?.mode === "ai" ? "connected" : ""}"></span>${esc(t(manual?.mode === "ai" ? "help.ai_mode" : "help.guide_mode"))}</div><div class="help-tabs" role="group" aria-label="${esc(t("help.title"))}"><button type="button" data-help="chat" class="${tab === "chat" ? "active" : ""}" aria-pressed="${tab === "chat"}">${esc(t("help.chat"))}</button><button type="button" data-help="manual" class="${tab === "manual" ? "active" : ""}" aria-pressed="${tab === "manual"}">${esc(t("help.manual"))}</button><button type="button" class="help-clear" data-help="clear" aria-label="${esc(t("help.clear"))}">↺</button></div>${
            loading
              ? `<p class="help-loading" role="status">${esc(t("loading"))}</p>`
              : error && !manual
                ? `<div class="help-loading"><p role="alert">${esc(error)}</p><button type="button" class="btn secondary" data-help="retry">${esc(t("help.retry"))}</button></div>`
                : tab === "manual"
                  ? `<div class="help-manual"><label class="sr-only" for="help-search">${esc(t("help.search"))}</label><input id="help-search" type="search" placeholder="${esc(t("help.search"))}" maxlength="100"><div id="help-manual-list">${manual?.articles.map((a) => article(a, true)).join("") || ""}</div></div>`
                  : `<div class="help-messages" role="log" aria-live="polite" aria-relevant="additions text">${
                      messages.length
                        ? messages
                            .map(
                              (m) =>
                                `<div class="help-message ${m.user ? "from-user" : "from-assistant"}">${m.user ? `<p>${esc(m.text)}</p>` : reply(m.reply)}</div>`,
                            )
                            .join("")
                        : `<div class="help-welcome"><span class="help-welcome-icon">✦</span><h3>${esc(t("help.welcome"))}</h3><p>${esc(t(manual?.mode === "ai" ? "help.external" : "help.local"))}</p><div class="help-suggestions">${suggestions()
                            .map(
                              (a) =>
                                `<button type="button" data-help-article="${a.id}">${esc(a.title)} ↗</button>`,
                            )
                            .join("")}</div></div>`
                    }${pending ? `<p class="help-pending" role="status">${esc(t("help.thinking"))}</p>` : ""}</div><form id="help-chat-form" class="help-composer"><label class="sr-only" for="help-question">${esc(t("help.question"))}</label><textarea id="help-question" rows="2" maxlength="800" placeholder="${esc(t("help.placeholder"))}" ${pending ? "disabled" : ""} required></textarea><button type="submit" aria-label="${esc(t("help.send"))}" ${pending ? "disabled" : ""}>${icon("M22 2 9 15 M22 2l-7 20-4-9-9-4z")}</button><small class="help-privacy">${esc(t("help.privacy"))}</small>${error ? `<p class="help-error" role="alert">${esc(error)}</p>` : ""}</form>`
          }<footer class="help-footer">${esc(t("help.transient"))}</footer></section>`
        : ""
    }`;
    if (open && tab === "chat") {
      const log = host.querySelector(".help-messages");
      if (log) log.scrollTop = log.scrollHeight;
    }
  }
  async function load() {
    const v = revision;
    loading = true;
    error = "";
    draw();
    try {
      const result = await api(
        "help?lang=" + encodeURIComponent(identity.locale),
      );
      if (v !== revision) return;
      manual = result;
    } catch {
      if (v === revision) error = t("help.unavailable");
    } finally {
      if (v === revision) {
        loading = false;
        draw();
        host.querySelector("#help-question")?.focus();
      }
    }
  }
  async function send(question, articleId) {
    if (!question.trim() || pending || !manual) return;
    const v = revision,
      r = ++request,
      last =
        messages
          .findLast((m) => m.reply?.articles.length)
          ?.reply.articles.map((a) => a.id) || [];
    pending = true;
    error = "";
    tab = "chat";
    messages.push({ user: true, text: question });
    if (messages.length > 40) messages = messages.slice(-40);
    draw();
    try {
      const result = await api("help/chat", {
        question,
        lang: identity.locale,
        page: identity.page,
        context_article_ids: last,
        ...(articleId ? { article_id: articleId } : {}),
      });
      if (v !== revision || r !== request) return;
      messages.push({ reply: result });
    } catch (e) {
      if (v === revision && r === request) error = e.message;
    } finally {
      if (v === revision && r === request) {
        pending = false;
        draw();
        host.querySelector("#help-question")?.focus();
      }
    }
  }
  host.addEventListener("click", (event) => {
    const route = event.target.closest("[data-help-route]");
    if (route) {
      open = false;
      draw();
      return;
    }
    const topic = event.target.closest("[data-help-article]");
    if (topic) {
      const a = manual?.articles.find(
        (a) => a.id === topic.dataset.helpArticle,
      );
      if (a) void send(a.title, a.id);
      return;
    }
    const b = event.target.closest("[data-help]");
    if (!b) return;
    const action = b.dataset.help;
    if (action === "toggle") {
      open = !open;
      draw();
      if (open && !manual) void load();
      else if (open) host.querySelector("#help-question")?.focus();
    }
    if (action === "close") {
      open = false;
      draw();
      host.querySelector(".help-launcher")?.focus();
    }
    if (action === "chat" || action === "manual") {
      tab = action;
      error = "";
      draw();
    }
    if (action === "clear") {
      request++;
      pending = false;
      messages = [];
      error = "";
      draw();
    }
    if (action === "retry") void load();
  });
  host.addEventListener("submit", (event) => {
    if (event.target.id !== "help-chat-form") return;
    event.preventDefault();
    const input = host.querySelector("#help-question");
    void send(input.value.trim());
  });
  host.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      open = false;
      draw();
      host.querySelector(".help-launcher")?.focus();
    }
    if (
      event.target.id === "help-question" &&
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.isComposing
    ) {
      event.preventDefault();
      void send(event.target.value.trim());
    }
  });
  host.addEventListener("input", (event) => {
    if (event.target.id !== "help-search") return;
    const q = event.target.value.toLocaleLowerCase(),
      list =
        manual?.articles.filter((a) =>
          (a.title + " " + a.steps.join(" ")).toLocaleLowerCase().includes(q),
        ) || [];
    host.querySelector("#help-manual-list").innerHTML =
      list.map((a) => article(a, true)).join("") ||
      `<p class="help-loading">${esc(t("help.no_topics"))}</p>`;
  });
  return {
    sync(next) {
      const nextKey = next ? [next.id, next.role, next.locale].join(":") : "";
      identity = next;
      if (key === nextKey) return;
      if (key !== nextKey) {
        revision++;
        request++;
        key = nextKey;
        manual = null;
        messages = [];
        pending = false;
        loading = false;
        error = "";
        open = false;
        tab = "chat";
      }
      draw();
    },
    reset() {
      this.sync(null);
    },
  };
}
