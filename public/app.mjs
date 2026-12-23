import {createHelpUI} from './help-ui.mjs';
import { translate, languages, readLocale, saveLocale, catalogues, formatDate } from './i18n.mjs';
import { createCrmUI } from './crm-ui.mjs';
import { createControls } from './control-ui.mjs';
import { createOperations } from './operations-ui.mjs';

const $ = selector => document.querySelector(selector);
const app = $('#app'), dialog = $('#dialog');
let locale = readLocale(), session = null, state = null, page = 'dashboard', query = '', selectedDate = '', doctorFilter = '', reportData = null, reportFrom = '', reportTo = '';
let toastTimer, modalSubmit, modalContext = null, personalAccounts=false, productionMode=false, counterOnly=false;
const t = (key, values) => translate(key, locale, values);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' })[char]);
const money = value => new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'ru-RU', { maximumFractionDigits: 0 }).format(Number(value || 0)) + ' UZS';
const number = value => new Intl.NumberFormat(locale === 'en' ? 'en-US' : 'ru-RU', { maximumFractionDigits: 3 }).format(Number(value || 0));
const dateText = value => formatDate(value, locale);
const timeText = value => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' }).format(new Date(value));
const dayOf = value => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Tashkent', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value));
const isRole = (...roles) => roles.includes(session?.user.role);
const icons = {
  lab:'M9 3h6 M10 3v6l-6 10a2 2 0 0 0 2 3h12a2 2 0 0 0 2-3L14 9V3 M8 15h8 M9 18h.1 M14 17h.1',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 3a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-3.87 M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  calendar:'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2 M8 14h2 M14 14h2 M8 18h2',
  doctor:'M6 3v5a6 6 0 0 0 12 0V3 M4 3h4 M16 3h4 M12 14v2a5 5 0 0 0 10 0v-3 M22 9a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  bed:'M3 18v3 M21 18v3 M3 10v8h18v-5a3 3 0 0 0-3-3H9 M3 6v4 M3 14h18 M9 10V7H3v3',
  wallet:'M20 7V5a2 2 0 0 0-2-2H5a3 3 0 0 0 0 6h15v12H5a3 3 0 0 1-3-3V6 M20 12h-5v5h5 M16 14.5h.1',
  kitchen:'M3 3v6a3 3 0 0 0 6 0V3 M6 3v19 M15 3v9h5 M20 3v19 M15 3a8 8 0 0 1 5 0',
  box:'M12 3 3 8l9 5 9-5-9-5 M3 8v10l9 5 9-5V8 M12 13v10 M7.5 5.5l9 5',
  expense:'M7 3h10v18l-5-3-5 3V3 M10 7h4 M10 11h4',
  chart:'M3 3v18h18 M7 16v-4 M12 16V8 M17 16V5',
  settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M10 2h4l1 3 3-1 2 3-2 2 1 3-1 3 2 2-2 3-3-1-1 3h-4l-1-3-3 1-2-3 2-2-1-3 1-3-2-2 2-3 3 1z',
  history:'M3 11a9 9 0 1 1 2 7 M3 4v7h7 M12 7v5l3 2',
  search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
  plus:'M12 5v14 M5 12h14', arrow:'M5 12h14 M13 6l6 6-6 6',
  chevron:'m9 5 7 7-7 7', down:'m6 9 6 6 6-6', check:'m5 12 4 4L19 6',
  logout:'M9 3H4v18h5 M13 8l5 4-5 4 M8 12h11', globe:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M3 12h18 M12 3a17 17 0 0 1 0 18 17 17 0 0 1 0-18',
  close:'m6 6 12 12 M6 18 18 6', bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  print:'M6 9V3h12v6 M6 17H3V9h18v8h-3 M6 14h12v8H6z M17 12h1',
  download:'M12 3v12 m-5-5 5 5 5-5 M3 16v5h18v-5', shield:'M12 3 3 7v5c0 5 9 9 9 9s9-4 9-9V7l-9-4 M8 12l3 3 5-6',
  menu:'M3 6h18 M3 12h18 M3 18h18', heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8',
  refresh:'M20 7A9 9 0 0 0 4 5L2 7 M2 2v5h5 M4 17a9 9 0 0 0 16 2l2-2 M22 22v-5h-5'
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name] || icons.grid}"/></svg>`;
// Hide all owner-only correction controls from reception; the API independently enforces this.
const ownerOnlyActions = new Set(['edit-patient','edit-bed','edit-service','staff-profile','staff-status','reset-login','reschedule','cancel-visit','followup-edit','followup-dismiss','cancel-reservation','transfer','discharge','void-charge','void-visit','void-crm-visit','new-charge','result-form','collect-sample','visit-note','prescribe','record-vitals','finish-visit']);
const restrictedAction = action => counterOnly && session?.user.role==='cashier' && ownerOnlyActions.has(action);
const button = (label, action, id = '', type = 'secondary', iconName = '') => restrictedAction(action)?'':`<button type="button" class="btn ${type}" data-action="${action}" data-id="${esc(id)}">${iconName ? icon(iconName) : ''}${esc(t(label))}</button>`;
const pill = (status, tone) => `<span class="pill ${tone || ({ waiting:'amber',in_progress:'blue',completed:'green',cancelled:'gray',occupied:'blue',available:'green',reserved:'amber',refund:'rose',deposit:'blue' })[status] || 'green'}"><span class="status-dot"></span>${esc(t(status))}</span>`;
const empty = () => `<div class="empty">${icon('box')}<strong>${esc(t('empty'))}</strong><span>${esc(t('empty_desc'))}</span></div>`;
const table = (headers, rows, cls = '') => rows.length ? `<div class="table-wrap ${cls}"><table><thead><tr>${headers.map(h => `<th>${esc(t(h))}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>` : empty();
const initials = name => String(name).replace(/^DEMO · /, '').split(' ').filter(Boolean).slice(0, 2).map(w => w[0]).join('');
const person = (name, secondary = '', id = null) => `<div class="person"><span class="avatar avatar-${Number(id || 1) % 4}">${esc(initials(name))}</span><div>${id ? `<button class="text-link" data-action="open-patient" data-id="${id}">${esc(name)}</button>` : `<strong>${esc(name)}</strong>`}<small>${esc(secondary)}</small></div></div>`;
const patientOptions = () => (state.patients || []).map(p => [p.id, `${p.name} · ${p.chart_number}`]);
const stockOptions = foodOnly => (state.stock || []).filter(s => !foodOnly || s.category === 'food').map(s => [s.id, `${s.name} (${t(s.unit)})`]);
function languageSelect() { return `<label class="language-control">${icon('globe')}<span class="sr-only">${esc(t('language'))}</span><select aria-label="${esc(t('language'))}" data-language>${languages.map(([code, label]) => `<option value="${code}" ${code === locale ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`; }
function toast(message, error = false) {
  const el = $('#toast'); el.textContent = message; el.className = 'toast' + (error ? ' error' : ''); el.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
}
async function api(path, data) {
  let response;
  try { response = await fetch('/api/' + path, { credentials: 'same-origin', headers: { 'content-type':'application/json', ...(session?.csrf ? { 'x-csrf-token':session.csrf } : {}) }, ...(data !== undefined ? { method:'POST', body:JSON.stringify(data) } : {}) }); }
  catch { throw Object.assign(new Error(t('err.network')), { code:'network' }); }
  const result = await response.json();
  if (!response.ok) { const code = result.error; throw Object.assign(new Error(t(catalogues.en['err.' + code] ? 'err.' + code : 'err.default')), { code, status:response.status }); }
  return result;
}
const routes = [
  ['dashboard','grid',['admin','manager','reception','doctor','nurse','cashier','kitchen','laboratory','diagnostics']],
  ['patients','users',['admin','manager','reception','doctor','nurse','cashier','laboratory','diagnostics']],
  ['reception','calendar',['admin','manager','reception', 'cashier']],
  ['visits','doctor',['admin','manager','reception', 'cashier','doctor']],
  ['followups','calendar',['admin','manager','reception', 'cashier','doctor']],
  ['doctor','doctor',['admin','doctor']],
  ['laboratory','lab',['admin','manager','reception', 'cashier','doctor','nurse','laboratory']],
  ['diagnostics','doctor',['admin','manager','reception', 'cashier','doctor','nurse','diagnostics']],
  ['wards','bed',['admin','manager','reception', 'cashier','nurse']],
  ['billing','wallet',['admin','manager','cashier']],
  ['kitchen','kitchen',['admin','manager','kitchen']],
  ['stock','box',['admin','manager','kitchen','nurse']],
  ['expenses','expense',['admin','manager','cashier']],
  ['reports','chart',['admin','manager','cashier','doctor']],
  ['tariffs','wallet',['admin','doctor']],
  ['notifications','bell',['admin']],
  ['audit','history',['admin','manager']],
  ['departments','heart',['admin','manager','reception', 'cashier','doctor','nurse']],
  ['integrations','shield',['admin']],
  ['account','shield',['admin','manager','reception','doctor','nurse','cashier','kitchen','laboratory','diagnostics']],
  ['settings','settings',['admin']]
];
function loginView() {
  helpUI.sync(null);
  document.documentElement.lang = locale === 'uz-Cyrl' ? 'uz-Cyrl' : locale.startsWith('uz') ? 'uz-Latn' : locale;
  app.innerHTML = `<div class="login-page"><section class="login-story"><a class="brand" href="#"><img class="brand-logo" src="/logo.svg" alt="DiHome"><span class="brand-wordmark">Di<span class="brand-light">Home</span><small>Medical Hospital</small></span></a><div class="login-message"><span class="eyebrow">${esc(t('workspace'))}</span><h1>${esc(t('login_title'))}</h1><p>${esc(t('login_desc'))}</p><div class="login-illustration"><div class="illustration-cross">+</div><div class="illustration-card">${icon('heart')}<span>${esc(t('patient_card'))}</span><i></i><i></i><i></i></div><div class="illustration-status">${icon('check')} ${esc(t('connected'))}</div></div><span class="login-features">${esc(t('login_features'))}</span></div><small>DiHome Medical Hospital · ${esc(t(productionMode?'live_mode':'demo'))}</small></section><section class="login-panel"><div class="login-top">${languageSelect()}</div><div class="login-form-wrap"><span class="login-badge">${icon('shield')} ${esc(t(productionMode?'live_mode':'demo'))}</span><h2>${esc(t('login_form_title'))}</h2><p>${esc(t('login_form_desc'))}</p><form id="login-form"><label for="username">${esc(t('username'))}</label><input id="username" name="username" autocomplete="username" required value="${personalAccounts?'':'admin'}"><label for="password">${esc(t('password'))}</label><input id="password" name="password" type="password" autocomplete="current-password" required value="${personalAccounts?'':'Demo2026!'}"><div class="form-error" role="alert" hidden></div><button class="btn primary login-submit" type="submit">${esc(t('sign_in'))}${icon('arrow')}</button></form>${personalAccounts?`<p class="info-note">${esc(t('personal_login_hint'))}</p>`:`<div class="demo-logins"><span>${esc(t('login_hint'))}</span><div>${[['admin','admin'],['doctor','doctor'],['cardiolog','department.cardiology'],['laboratory','nav.laboratory'],['diagnostics','diagnostic'],['cashier','cashier'],['kitchen','kitchen'],['nurse','nurse'],['manager','manager']].filter(([user])=>!counterOnly||['admin','cashier'].includes(user)).map(([user,label]) => `<button class="demo-account ${user === 'admin' ? 'selected' : ''}" data-action="demo-account" data-id="${user}">${esc(t(label))}</button>`).join('')}</div><small>Demo2026!</small></div>`}<p class="demo-note">${esc(t(productionMode?'live_note':'demo_note'))}</p></div></section></div>`;
  $('#login-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget, submit = form.querySelector('[type=submit]'); submit.disabled = true;
    try { session = await api('login', Object.fromEntries(new FormData(form))); await refresh(); }
    catch (error) { const el = form.querySelector('.form-error'); el.textContent = error.message; el.hidden = false; }
    finally { submit.disabled = false; }
  });
}
async function refresh() { if(session?.user.must_change_password)return firstPasswordView();state = await api('state');crmUI.invalidateReport(); session.user = state.user; selectedDate ||= state.today; reportFrom ||= state.today; reportTo ||= state.today; render(); }
function navigate(next) { query = ''; location.hash = next; if (page === next) render(); }
function render() {
  if(session?.user.must_change_password)return firstPasswordView();
  if (!session || !state) return loginView();
  page = location.hash.replace('#','') || 'dashboard';
  const allowed = routes.filter(r => r[2].includes(session.user.role)&&(!counterOnly||r[0]!=='doctor'));
  if (!allowed.some(r => r[0] === page)) page = 'dashboard';
  document.documentElement.lang = locale === 'uz-Cyrl' ? 'uz-Cyrl' : locale.startsWith('uz') ? 'uz-Latn' : locale;
  document.title = `${state.settings.clinic_name} · ${t('nav.' + page)}`;
  const low = (state.stock || []).filter(s => s.quantity <= s.minimum);
  app.innerHTML = `<div class="app-layout"><aside class="sidebar"><a class="brand" href="#dashboard"><img class="brand-logo" src="/logo.svg" alt="DiHome"><span class="brand-wordmark">Di<span class="brand-light">Home</span><small>Medical Hospital</small></span></a><div class="clinic-switch"><span class="clinic-mini">${icon('heart')}</span><div><strong>${esc(state.settings.clinic_name)}</strong><small>${esc(t(productionMode?'live_mode':'demo'))}</small></div><span class="online-dot"></span></div><nav aria-label="${esc(t('workspace'))}"><div class="nav-heading">${esc(t('main'))}</div>${allowed.map(([key, glyph]) => `${key === 'expenses' ? `<div class="nav-heading management">${esc(t('management'))}</div>` : ''}<a href="#${key}" class="nav-item ${page === key ? 'active' : ''}" ${page === key ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${esc(t('nav.' + key))}</span>${key === 'stock' && low.length ? `<span class="nav-count">${low.length}</span>` : ''}</a>`).join('')}</nav><div class="sidebar-bottom"><span class="local-icon">${icon('shield')}</span><div><strong>${esc(t(productionMode?'live_mode':'demo'))}</strong><small>${esc(t('connected'))}</small></div></div></aside><div class="app-content"><header class="topbar"><button class="icon-btn mobile-menu" data-action="menu" aria-label="${esc(t('workspace'))}">${icon('menu')}</button>${state.patients ? `<label class="global-search">${icon('search')}<span class="sr-only">${esc(t('search'))}</span><input id="global-search" placeholder="${esc(t('search'))}" value="${esc(query)}" autocomplete="off"></label>` : `<span class="topbar-title">${esc(t('workspace'))}</span>`}<div class="topbar-right">${languageSelect()}${low.length ? `<button class="icon-btn notification-btn" data-action="alerts" aria-label="${esc(t('notifications'))}">${icon('bell')}<span></span></button>` : ''}<span class="topbar-divider"></span><div class="current-user"><span class="avatar avatar-admin">${esc(initials(session.user.name))}</span><div><strong>${esc(session.user.name)}</strong><small>${esc(t(session.user.role))}</small></div></div><button class="icon-btn" data-action="logout" aria-label="${esc(t('logout'))}" title="${esc(t('logout'))}">${icon('logout')}</button></div></header><main id="main-content"></main><footer class="app-footer"><span>DiHome Medical Hospital · ${esc(t(productionMode?'live_mode':'demo'))}</span><span>${esc(t(productionMode?'live_note':'demo_note'))}</span></footer></div></div>`;
  renderMain();
  helpUI.sync({id:session.user.id,role:session.user.role,locale,page});
}
function renderMain() {
  const target = $('#main-content'); if (!target) return;
  const title = page === 'dashboard' && state.crm && isRole('admin','manager','reception','doctor','cashier') ? crmUI.ownTitle() : page === 'dashboard' ? t('welcome_title') : t('nav.' + page);
  const desc = ({ dashboard:dateText(state.today), patients:t(productionMode?'live_note':'demo_note'), reception:t('welcome_desc'), doctor:t('daily_schedule'), wards:t('minimum_day'), kitchen:t('kitchen_desc'), stock:t('stock_desc'), expenses:t('expense_note'), reports:t('reports_desc'), audit:t('audit_desc'), billing:t('cash_flow_note'), settings:t('workspace'),departments:t('profile_note'),laboratory:t('lab_desc'),diagnostics:t('diagnostics_desc') })[page];
  const mainAction = ['dashboard','patients','visits'].includes(page)&&isRole('admin','manager','reception', 'cashier','doctor')?button('quick_entry','quick-visit','','primary','plus'):['patients','dashboard'].includes(page) && isRole('admin','manager','reception', 'cashier') ? button('add_patient','new-patient','','primary','plus') : page === 'reception' ? button('new_appointment','new-appointment','','primary','plus') : page === 'wards' ? button('new_reservation','new-reservation','','primary','plus') : page === 'billing' ? button('take_payment','new-payment','','primary','plus') : page === 'expenses' ? button(isRole('admin')?'new_expense':'request_expense','new-expense','','primary','plus') : page === 'stock' && !isRole('nurse') ? button('receive_stock','receive-stock','','primary','plus') : ['laboratory','diagnostics'].includes(page)&&isRole('admin','manager','reception', 'cashier','doctor','nurse') ? button('new_order','new-order',page==='laboratory'?'laboratory':'diagnostic','primary','plus') : page === 'kitchen' ? button('new_recipe','new-recipe','','primary','plus') : '';
  target.innerHTML = `${counterOnly&&isRole('cashier')?`<p class="info-note">${esc(t('counter_readonly_hint'))}</p>`:''}<div class="page-heading"><div><div class="breadcrumb">${esc(state.settings.clinic_name)} <span>/</span> ${esc(t('nav.' + page))}</div><h1>${esc(title)}</h1><p>${esc(desc || '')}</p></div><div class="page-actions">${mainAction}${counterOnly&&['patients','dashboard','wards'].includes(page)?button('add_patient','new-patient','','secondary','plus'):''}<button class="icon-btn refresh-btn" data-action="refresh" aria-label="${esc(t('refresh'))}">${icon('refresh')}</button></div></div>${({ dashboard:()=>crmUI.dashboardView(),patients:()=>state.crm?crmUI.patientView():patientsView(),visits:()=>crmUI.visitsView(),followups:()=>crmUI.followupsView(),tariffs:()=>crmUI.tariffsView(),notifications:()=>crmUI.notificationView(),integrations:()=>crmUI.integrationView(),account:()=>crmUI.accountView(),reception:scheduleView,doctor:scheduleView,wards:wardsView,billing:billingView,kitchen:kitchenView,stock:stockView,expenses:expensesView,reports:()=>crmUI.reportsView(),settings:settingsView,audit:auditView,departments:()=>operations.departmentsView(),laboratory:()=>operations.ordersView('laboratory'),diagnostics:()=>operations.ordersView('diagnostic') })[page]()}`;
  void crmUI.mount(page);
}
function metric(label, value, glyph, tone = 'green', hint = '') { return `<article class="metric"><div><span>${esc(t(label))}</span><strong>${esc(value)}</strong>${hint ? `<small>${esc(hint)}</small>` : ''}</div><span class="metric-icon ${tone}">${icon(glyph)}</span></article>`; }
function appointmentRows(list, compact = false) {
  return list.map(a => `<tr><td><span class="time-cell">${timeText(a.start_at)}</span>${!compact ? `<small class="cell-small">${dateText(a.start_at)}</small>` : ''}</td><td>${person(a.patient_name, a.chart_number, a.patient_id)}</td><td><span class="doctor-name">${esc(a.doctor_name)}</span><small class="cell-small">${esc(a.specialty)}</small></td><td>${pill(a.status)}</td><td><div class="row-actions">${page === 'doctor' || isRole('doctor') ? button('examination','visit-note',a.id,'table-btn','doctor') : button('open','open-patient',a.patient_id,'table-btn','chevron')}${!compact ? `<a class="btn table-btn" target="_blank" rel="noopener" href="/api/appointments/${a.id}/ticket?lang=${encodeURIComponent(locale)}&paper=80" title="${esc(t('queue_ticket'))}">${icon('print')}<span class="sr-only">${esc(t('queue_ticket'))}</span></a>` : ''}${!compact && a.status==='waiting' && isRole('admin','manager','reception', 'cashier') ? button('reschedule','reschedule',a.id,'table-btn')+(!state.crm?.visits.some(v=>v.appointment_id===a.id)&&(!a.service_id||isRole('admin'))?button('cancel','cancel-visit',a.id,'table-btn danger-text'):'') : ''}${counterOnly&&isRole('admin')&&['waiting','in_progress'].includes(a.status)?button('counter_complete','finish-visit',a.id,'table-btn'):''}</div></td></tr>`);
}
function dashboardView() {
  if(isRole('laboratory','diagnostics'))return operations.ordersView(isRole('laboratory')?'laboratory':'diagnostic');
  const appointments = (state.appointments || []).filter(a => dayOf(a.start_at) === state.today && a.status !== 'cancelled');
  const occupied = state.admissions?.length || 0, totalBeds = state.beds?.length || 0;
  const report = state.report;
  const metrics = state.patients ? metric('patients_today', appointments.length,'calendar','green',t('daily_schedule')) + metric('total_patients',state.patients.length,'users','blue',t('patient_card')) + (state.beds ? metric('occupied_beds',`${occupied} / ${totalBeds}`,'bed','purple',`${totalBeds - occupied} ${t('available_beds').toLowerCase()}`) : metric('completed',appointments.filter(a => a.status === 'completed').length,'doctor','purple')) + (report ? metric('today_received',money(report.received),'wallet','amber') : metric('waiting',appointments.filter(a => a.status === 'waiting').length,'calendar','amber')) : metric('active_stays',state.diets.reduce((n,d) => n + d.count,0),'bed') + metric('recipes',state.recipes?.length || 0,'kitchen','blue') + metric('low_stock',(state.stock || []).filter(s => s.quantity <= s.minimum).length,'box','amber');
  return `<section class="welcome-banner"><div><span class="banner-date">${icon('calendar')}${esc(dateText(state.today))}</span><h2>${esc(t('greeting',{name:session.user.name}))}</h2><p>${esc(t('welcome_desc'))}</p>${isRole('admin','manager','reception', 'cashier') ? button('new_appointment','new-appointment','','banner-btn','plus') : ''}</div><div class="banner-art" aria-hidden="true"><span class="art-circle"></span><div class="art-calendar"><div></div><i></i><i></i><i></i><i></i><i></i><i></i><i></i><span>${icon('check')}</span></div><span class="art-plus">+</span></div></section><section class="metrics">${metrics}</section><div class="dashboard-grid"><section class="panel schedule-panel"><div class="panel-heading"><div><span class="section-eyebrow">${esc(t('today'))}</span><h2>${esc(t(state.appointments ? 'daily_schedule' : 'production_history'))}<span class="count-badge">${state.appointments ? appointments.length : state.productions?.length || 0}</span></h2></div><a href="#${state.appointments ? (isRole('doctor') ? 'doctor' : 'reception') : 'kitchen'}" class="subtle-link">${esc(t('view_all'))}${icon('arrow')}</a></div>${state.appointments ? table(['time','patient','doctor','status','action'],appointmentRows(appointments.sort((a,b) => a.start_at.localeCompare(b.start_at)).slice(0,6),true)) : productionTable()}</section><aside class="dashboard-side">${state.beds ? `<section class="panel"><div class="panel-heading"><h2>${esc(t('ward_overview'))}</h2>${icon('bed')}</div><div class="occupancy"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="47" fill="none" stroke="#edf2f1" stroke-width="11"/><circle cx="60" cy="60" r="47" fill="none" stroke="#138d7d" stroke-width="11" stroke-dasharray="${295.31 * occupied / (totalBeds || 1)} 295.31" transform="rotate(-90 60 60)" stroke-linecap="round"/></svg><div><strong>${Math.round(100 * occupied / (totalBeds || 1))}%</strong><span>${esc(t('occupied'))}</span></div></div><div class="occupancy-legend"><span><i class="legend-dot green"></i>${esc(t('occupied'))}<strong>${occupied}</strong></span><span><i class="legend-dot gray"></i>${esc(t('available'))}<strong>${totalBeds - occupied}</strong></span></div><a class="panel-bottom-link" href="#wards">${esc(t('nav.wards'))}${icon('arrow')}</a></section>` : ''}${report ? `<section class="panel"><div class="panel-heading"><h2>${esc(t('financial_overview'))}</h2>${icon('chart')}</div><div class="finance-lines"><span>${esc(t('received'))}<strong class="positive">${money(report.received)}</strong></span><span>${esc(t('today_expenses'))}<strong>${money(report.expenses)}</strong></span><span class="finance-total">${esc(t('cash_flow'))}<strong>${money(report.cash_flow)}</strong></span></div></section>` : ''}${(state.stock || []).some(s => s.quantity <= s.minimum) ? `<section class="stock-callout">${icon('box')}<div><strong>${esc(t('low_stock'))}</strong><p>${esc(t('stock_alert',{count:state.stock.filter(s => s.quantity <= s.minimum).length}))}</p><a href="#stock">${esc(t('open'))}${icon('arrow')}</a></div></section>` : ''}</aside></div>`;
}
function patientsView() {
  const list = state.patients.filter(p => `${p.name} ${p.phone} ${p.chart_number}`.toLowerCase().includes(query.toLowerCase()));
  return `<section class="panel"><div class="panel-heading"><h2>${esc(t('nav.patients'))}<span class="count-badge">${list.length}</span></h2>${isRole('admin','manager') ? `<a class="btn secondary" href="/api/export?type=patients">${icon('download')}${esc(t('export_csv'))}</a>` : ''}</div>${table(['patient','phone','birth_date',...(list.some(p=>p.account) ? ['debt'] : []),'action'],list.map(p=>`<tr><td>${person(p.name,p.chart_number,p.id)}</td><td>${esc(p.phone || '—')}</td><td>${dateText(p.birth_date)}</td>${p.account ? `<td class="${p.account.debt ? 'negative' : 'muted'}">${money(p.account.debt)}</td>` : ''}<td>${button('patient_card','open-patient',p.id,'table-btn','chevron')}</td></tr>`))}</section>`;
}
function scheduleView() {
  let list = state.appointments.filter(a => dayOf(a.start_at) === selectedDate);
  if (doctorFilter) list = list.filter(a => a.doctor_id === Number(doctorFilter));
  list.sort((a,b) => a.start_at.localeCompare(b.start_at));
  return `<section class="panel"><div class="panel-heading"><h2>${esc(t('daily_schedule'))}<span class="count-badge">${list.length}</span></h2><div class="filters"><label class="sr-only" for="schedule-date">${esc(t('date'))}</label><input id="schedule-date" type="date" value="${selectedDate}">${!isRole('doctor') ? `<label class="sr-only" for="doctor-filter">${esc(t('doctor'))}</label><select id="doctor-filter"><option value="">${esc(t('all'))}</option>${state.doctors.map(d=>`<option value="${d.id}" ${String(d.id)===doctorFilter?'selected':''}>${esc(d.name)}</option>`).join('')}</select>` : ''}</div></div>${table(['time','patient','doctor','status','action'],appointmentRows(list))}</section>`;
}
function wardsView() {
  const occupied = state.admissions.length;
  return `<section class="metrics three">${metric('occupied_beds',occupied,'bed','blue')}${metric('available_beds',state.beds.length-occupied,'bed','green')}${metric('reservations',state.reservations.length,'calendar','amber')}</section><section class="panel beds-panel"><div class="panel-heading"><h2>${esc(t('nav.wards'))}</h2><div class="page-actions">${button('admit','new-admission','','secondary','plus')}${isRole('admin','manager') ? button('add_bed','new-bed','','secondary','plus') : ''}</div></div><div class="bed-grid">${state.beds.map(b=>{
    const a = state.admissions.find(a=>a.bed_id===b.id), r = state.reservations.find(r=>r.bed_id===b.id && r.start_date<=state.today && r.end_date>state.today), status=a?'occupied':r?'reserved':'available';
    return `<article class="bed-card ${status}"><div class="bed-card-top"><span class="bed-card-icon">${icon('bed')}</span>${pill(status)}</div><div class="bed-heading"><h3>${esc(b.name)}</h3>${isRole('admin')?button('edit','edit-bed',b.id,'table-btn'):''}</div><span class="bed-ward">${esc(b.ward)}</span><div class="bed-card-person">${a ? `<button class="text-link" data-action="open-patient" data-id="${a.patient_id}">${esc(a.patient_name)}</button><small>${dateText(a.start_date)}</small>` : `<span>${esc(t(status))}</span>`}</div><div class="bed-card-bottom"><strong>${money(b.daily_rate)}<small> / ${esc(t('per_day'))}</small></strong>${!a?`<button class="icon-btn" data-action="new-reservation" data-id="${b.id}" aria-label="${esc(t('new_reservation'))}">${icon('plus')}</button>`:''}</div></article>`;
  }).join('')}</div></section><section class="panel"><div class="panel-heading"><h2>${esc(t('active_stays'))}</h2></div>${table(['patient','bed','start_date','ward_estimate','actions'],state.admissions.map(a=>`<tr><td>${person(a.patient_name,a.chart_number,a.patient_id)}</td><td><strong>${esc(a.bed_name)}</strong><small class="cell-small">${esc(a.ward)}</small></td><td>${dateText(a.start_date)}</td><td>${money(a.estimate.total)}</td><td><div class="row-actions">${button('transfer','transfer',a.id,'table-btn')}${button('discharge','discharge',a.id,'table-btn')}</div></td></tr>`))}</section><section class="panel"><div class="panel-heading"><h2>${esc(t('reservations'))}</h2></div>${table(['patient','bed','reservation_start','reservation_end','actions'],state.reservations.map(r=>`<tr><td>${esc(r.patient_name)}</td><td>${esc(r.bed_name)}</td><td>${dateText(r.start_date)}</td><td>${dateText(r.end_date)}</td><td><div class="row-actions">${r.start_date<=state.today&&r.end_date>state.today?button('admit','admit-reservation',r.id,'table-btn'):''}${button('cancel','cancel-reservation',r.id,'table-btn danger-text')}</div></td></tr>`))}</section>`;
}
function billingView() {
  return `${controls.approvalPanel()}${operations.shiftPanel()}<section class="metrics three">${metric('received',money(state.report.received),'wallet')}${metric('patient_debt',money(state.report.patient_debt),'expense','amber')}${metric('patient_credit',money(state.report.patient_credit),'shield','blue')}</section><section class="panel"><div class="panel-heading"><h2>${esc(t('transactions'))}</h2>${isRole('admin')?button('add_charge','new-charge','','secondary','plus'):''}</div>${table(['date','patient','kind','method','amount','action'],state.payments.map(p=>`<tr><td>${dateText(p.created_at)}<small class="cell-small">${timeText(p.created_at)}</small></td><td>${person(p.patient_name,p.chart_number,p.patient_id)}</td><td>${pill(p.kind)}</td><td>${esc(t(p.method==='transfer'?'transfer_method':p.method))}</td><td class="money-cell ${p.kind==='refund'?'negative':'positive'}">${p.kind==='refund'?'−':'+'}${money(p.amount)}</td><td>${button('print','receipt',p.id,'table-btn','print')}</td></tr>`))}</section><section class="panel"><div class="panel-heading"><h2>${esc(t('balance'))}</h2></div>${table(['patient','billed','received','debt','credit','action'],state.patients.map(p=>`<tr><td>${person(p.name,p.chart_number,p.id)}</td><td>${money(p.account.charges)}</td><td>${money(p.account.paid)}</td><td class="${p.account.debt?'negative':''}">${money(p.account.debt)}</td><td class="positive">${money(p.account.credit)}</td><td>${button('take_payment','new-payment',p.id,'table-btn')}</td></tr>`))}</section>${operations.shiftHistory()}`;
}
function productionTable() { return table(['date','recipe_name','portions','cost','portion_cost'],(state.productions || []).map(p=>`<tr><td>${dateText(p.created_at)}</td><td><strong>${esc(p.recipe_name)}</strong></td><td>${p.portions}</td><td>${money(p.cost)}</td><td>${money(p.unit_cost)}</td></tr>`)); }
function kitchenView() {
  return `<section class="diet-cards">${['standard','diabetic','low_salt','soft'].map(d=>`<article class="diet-card"><span class="metric-icon ${d==='standard'?'green':d==='diabetic'?'blue':d==='low_salt'?'amber':'purple'}">${icon('kitchen')}</span><div><span>${esc(t(d))}</span><strong>${state.diets.find(x=>x.diet===d)?.count || 0}<small> ${esc(t('patient'))}</small></strong></div></article>`).join('')}</section><div class="section-title"><h2>${esc(t('recipes'))}</h2><span>${state.recipes.length} ${esc(t('records'))}</span></div><section class="recipe-grid">${state.recipes.map(r=>`<article class="panel recipe-card"><div class="recipe-title"><span class="recipe-icon">${icon('kitchen')}</span><div><h3>${esc(r.name)}</h3>${pill(r.diet,'gray')}</div></div><p class="muted small">${esc(t('ingredients'))}</p><div class="ingredient-list">${r.ingredients.map(i=>`<span>${esc(i.name)}<strong>${number(i.quantity/1000)} ${esc(t(i.unit))}</strong></span>`).join('')}</div><div class="recipe-cost"><span>${esc(t('portion_cost'))}</span><strong>${money(r.ingredients.reduce((n,i)=>n+i.quantity*i.unit_cost/1000,0))}</strong></div>${button('cook','cook',r.id,'primary','kitchen')}</article>`).join('') || empty()}</section><section class="panel"><div class="panel-heading"><h2>${esc(t('production_history'))}</h2></div>${productionTable()}</section>`;
}
function stockView() {
  return `<section class="panel"><div class="panel-heading"><h2>${esc(t('nav.stock'))}<span class="count-badge">${state.stock.length}</span></h2><div class="row-actions">${!isRole('nurse') ? button('add_item','new-stock-item','','secondary','plus') : ''}${button('issue_stock','issue-stock','','secondary','box')}</div></div>${table(['item_name','category','stock_remaining','minimum','unit_cost','status'],state.stock.map(i=>`<tr><td><strong>${esc(i.name)}</strong></td><td>${esc(t(i.category))}</td><td class="quantity-cell">${number(i.quantity/1000)} <span class="muted">${esc(t(i.unit))}</span></td><td>${number(i.minimum/1000)} ${esc(t(i.unit))}</td><td>${money(i.unit_cost)}</td><td>${i.quantity<=i.minimum?`<span class="pill amber">${icon('box')}${esc(t('low_stock'))}</span>`:pill('in_stock')}</td></tr>`))}</section><section class="panel"><div class="panel-heading"><h2>${esc(t('stock_movements'))}</h2></div>${table(['date','item_name','quantity','reason'],state.stock_moves.map(m=>`<tr><td>${dateText(m.created_at)}</td><td>${esc(m.item_name)}</td><td class="${m.quantity>0?'positive':'negative'}">${m.quantity>0?'+':''}${number(m.quantity/1000)} ${esc(t(m.unit))}</td><td>${esc(m.reason)}</td></tr>`))}</section>`;
}
function expensesView() {
  const sum = state.expenses.reduce((n,e)=>n+e.amount,0);
  return `<section class="metrics three">${metric('today_expenses',money(state.report.expenses),'expense','amber')}${metric('total',money(sum),'wallet','blue')}${metric('stock_purchase',money(state.expenses.filter(e=>e.category==='stock_purchase').reduce((n,e)=>n+e.amount,0)),'box')}</section><section class="panel"><div class="panel-heading"><h2>${esc(t('nav.expenses'))}</h2>${isRole('admin','manager')?`<a class="btn secondary" href="/api/export?type=expenses">${icon('download')}${esc(t('export_csv'))}</a>`:''}</div>${table(['date','title','category','amount'],state.expenses.map(e=>`<tr><td>${dateText(e.date)}</td><td><strong>${esc(e.title)}</strong></td><td>${esc(t(e.category))}</td><td class="money-cell">${money(e.amount)}</td></tr>`))}</section>`;
}
function reportsView() {
  const r = reportData || state.report;
  return `<section class="panel report-filter"><form id="report-form"><div><label for="report-from">${esc(t('from'))}</label><input id="report-from" name="from" type="date" required value="${reportFrom}"></div><div><label for="report-to">${esc(t('to'))}</label><input id="report-to" name="to" type="date" required value="${reportTo}"></div><button class="btn primary" type="submit">${icon('chart')}${esc(t('apply'))}</button>${isRole('admin','manager')?`<a class="btn secondary" href="/api/export?type=payments">${icon('download')}${esc(t('export_csv'))}</a>`:''}</form></section><section class="metrics">${metric('received',money(r.received),'wallet')}${metric('refunded',money(r.refunded),'history','blue')}${metric('today_expenses',money(r.expenses),'expense','amber')}${metric('cash_flow',money(r.cash_flow),'chart','purple')}</section><div class="report-grid"><section class="panel"><div class="panel-heading"><h2>${esc(t('method'))}</h2></div><div class="finance-lines">${r.by_method.map(m=>`<span>${esc(t(m.method==='transfer'?'transfer_method':m.method))}<strong>${money(m.amount)}</strong></span>`).join('') || empty()}</div></section><section class="panel"><div class="panel-heading"><h2>${esc(t('nav.expenses'))}</h2></div><div class="finance-lines">${r.expense_categories.map(e=>`<span>${esc(t(e.category))}<strong>${money(e.amount)}</strong></span>`).join('') || empty()}</div></section></div><section class="panel"><div class="panel-heading"><h2>${esc(t('financial_overview'))}</h2></div><div class="finance-lines"><span>${esc(t('billed'))}<strong>${money(r.billed)}</strong></span><span>${esc(t('patient_debt'))}<strong>${money(r.patient_debt)}</strong></span><span>${esc(t('patient_credit'))}<strong>${money(r.patient_credit)}</strong></span></div><p class="info-note">${esc(t('cash_flow_note'))}</p></section>`;
}
function settingsView() {
  return `<div class="settings-grid"><section class="panel"><div class="panel-heading"><h2>${esc(t('clinic_info'))}</h2></div><form id="settings-form" class="settings-form">${field('clinic_name','clinic_name','text',{value:state.settings.clinic_name})}${field('phone','phone','tel',{value:state.settings.phone})}${field('address','address','text',{value:state.settings.address})}<button class="btn primary" type="submit">${esc(t('save'))}</button></form></section><section class="panel"><div class="panel-heading"><h2>${esc(t('backups'))}</h2>${button('create_backup','backup','','secondary','download')}</div><p class="info-note">${esc(t('backup_note'))}</p><div class="backup-list">${state.backups.map(name=>`<a href="/api/backup/download?name=${encodeURIComponent(name)}">${icon('download')}<span>${esc(name)}</span></a>`).join('') || empty()}</div></section></div><section class="panel"><div class="panel-heading"><h2>${esc(t('staff'))}</h2>${button('add_staff','new-user','','secondary','plus')}</div>${table(['name','username','role','department','work_days','source_status','actions'],state.users.map(u=>`<tr><td>${esc(u.name)}</td><td><code>${esc(u.username)}</code></td><td>${esc(t(counterOnly&&u.role==='doctor'?'doctor_directory':u.role))}</td><td>${esc(u.department_code?t('department.'+u.department_code):(u.specialty||'—'))}</td><td>${['doctor','laboratory','diagnostics'].includes(u.role)?`${esc(u.work_start)}–${esc(u.work_end)}<small class="cell-small">${esc(u.work_days)}</small>`:'—'}</td><td><span class="source-tag">${esc(operations.sourceLabel(u.source_status))}</span>${pill(u.active?'active':'inactive',u.active?'green':'gray')}</td><td><div class="row-actions">${button('edit','staff-profile',u.id,'table-btn')}${u.id!==session.user.id&&(!counterOnly||u.role!=='doctor')?button('reset_login','reset-login',u.id,'table-btn'):''}${u.id!==session.user.id?button(u.active?'disable':'enable','staff-status',u.id,'table-btn'):''}</div></td></tr>`))}</section><section class="panel"><div class="panel-heading"><h2>${esc(t('price_list'))}</h2>${button('add_service','new-service','','secondary','plus')}</div>${table(['service','department','kind','amount','source_status','action'],state.services.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(s.department_code?t('department.'+s.department_code):'—')}</td><td>${esc(t(s.kind))}</td><td>${money(s.price)}</td><td><span class="source-tag">${esc(operations.sourceLabel(s.source_status))}</span></td><td>${button('edit','edit-service',s.id,'table-btn')}</td></tr>`))}</section>${state.service_drafts?.length?`<section class="panel"><div class="panel-heading"><h2>${esc(t('pending_tariffs'))}</h2></div><p class="info-note">${esc(t('pending_tariff_hint'))}</p>${table(['service','department','source_status','action'],state.service_drafts.map(s=>`<tr><td>${esc(s.name)}</td><td>${esc(t('department.'+s.department_code))}</td><td><span class="source-tag">${esc(t('pending_price'))}</span></td><td>${button('confirm_service_price','edit-service',s.id,'table-btn')}</td></tr>`))}</section>`:''}<section class="panel"><div class="panel-heading"><h2>${esc(t('password_change'))}</h2>${button('password_change','password','','secondary','shield')}</div></section>`;
}
function auditView() { return controls.auditView(); }

let fieldId = 0;
function field(name, label, type = 'text', opts = {}) {
  const id = 'field-' + (++fieldId), value = opts.value ?? '';
  const attrs = `id="${id}" name="${name}" ${opts.required === false ? '' : 'required'} ${opts.min !== undefined ? `min="${esc(opts.min)}"` : ''} ${opts.max !== undefined ? `max="${esc(opts.max)}"` : ''} ${opts.step ? `step="${opts.step}"` : ''} ${opts.readonly ? 'readonly' : ''}`;
  const input = type === 'select' ? `<select ${attrs}>${opts.required === false ? `<option value="">— ${esc(t('select'))} —</option>` : ''}${(opts.options || []).map(([v,l])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(l)}</option>`).join('')}</select>` : type === 'textarea' ? `<textarea ${attrs} rows="${opts.rows || 3}" maxlength="10000">${esc(value)}</textarea>` : type === 'checkbox' ? `<input ${attrs} type="checkbox" value="1" ${value?'checked':''}>` : `<input ${attrs} type="${type}" value="${esc(value)}" ${type==='password'?'autocomplete="new-password" minlength="8" maxlength="128"':type==='text'?'maxlength="250"':''}>`;
  return `<div class="form-field ${type==='textarea' || opts.full?'full':''} ${type==='checkbox'?'checkbox-field':''}"><label for="${id}">${esc(t(label))}</label>${input}${opts.hint?`<small>${esc(t(opts.hint))}</small>`:''}</div>`;
}
function openForm(title, html, handler, options = {}) {
  modalContext = options.context || null; modalSubmit = handler;
  dialog.className = [options.wide ? 'wide' : '', options.className || ''].filter(Boolean).join(' ');
  dialog.innerHTML = `<div class="dialog-heading"><div><span class="section-eyebrow">${esc(state.settings.clinic_name)}</span><h2 id="dialog-title">${esc(t(title))}</h2></div><button class="icon-btn" data-action="close-dialog" aria-label="${esc(t('close'))}">${icon('close')}</button></div><form id="modal-form"><div class="form-grid">${html}</div><div class="form-error" role="alert" hidden></div><div class="dialog-footer">${button('cancel','close-dialog')}<button type="submit" class="btn primary">${icon('check')}${esc(t(options.submit || 'save'))}</button></div></form>`;
  if (!dialog.open) dialog.showModal();
  $('#modal-form').addEventListener('submit', async event => {
    event.preventDefault(); const form = event.currentTarget, submit = form.querySelector('[type=submit]'), errorBox = form.querySelector('.form-error');
    if (!form.reportValidity()) return; submit.disabled = true; errorBox.hidden = true;
    try { await handler(Object.fromEntries(new FormData(form)), form); dialog.close(); modalContext = null; toast(t('saved')); await refresh();if(options.afterSave)await options.afterSave(); }
    catch (error) { errorBox.textContent = error.message; errorBox.hidden = false; }
    finally { submit.disabled = false; }
  });
}
function patientField(value = '') { return field('patient_id','patient','select',{value,options:patientOptions()}); }
function bedField(value = '', availableOnly = false) { return field('bed_id','bed','select',{value,options:state.beds.filter(b=>!availableOnly||!state.admissions.some(a=>a.bed_id===b.id)).map(b=>[b.id,`${b.name} · ${b.ward} · ${money(b.daily_rate)}`])}); }
function dietField(value = 'standard', inherit = false) { return field('diet','diet','select',{value,options:[...(inherit ? [['auto',t('prescribed_diet')]] : []),...['standard','diabetic','low_salt','soft'].map(d=>[d,t(d)])]}); }
function newPatient() { openForm('add_patient',field('name','name')+field('phone','phone','tel',{required:false})+field('birth_date','birth_date','date',{required:false,max:state.today})+field('sex','sex','select',{options:['male','female','other'].map(s=>[s,t(s)])})+field('address','address','text',{required:false,full:true})+field('allergy','allergy','textarea',{required:false}),data=>api('patients',data)); }
function editPatient(id) {
  const p=state.patients.find(p=>p.id===Number(id));
  openForm('edit',field('name','name','text',{value:p.name})+field('phone','phone','tel',{required:false,value:p.phone})+field('birth_date','birth_date','date',{value:p.birth_date,required:false,max:state.today})+field('sex','sex','select',{value:p.sex,options:['male','female','other'].map(s=>[s,t(s)])})+field('address','address','text',{value:p.address,required:false,full:true})+field('allergy','allergy','textarea',{value:p.allergy,required:false}),data=>api('patients/update',{...data,id:p.id}));
}
function editBed(id) {
  const b=state.beds.find(b=>b.id===Number(id));
  openForm('edit',field('ward','ward','text',{value:b.ward})+field('name','bed_name','text',{value:b.name})+field('daily_rate','daily_rate','number',{value:b.daily_rate,min:0,step:1}),data=>api('beds/update',{...data,id:b.id}));
}
function newAppointment(id, doctorId='') {
  const selected=state.doctors.find(d=>d.id===Number(doctorId))||state.doctors[0];
  const choices=doc=>state.services.filter(s=>s.kind==='consultation'&&(!s.department_code||s.department_code===doc.department_code));
  const candidates=selected?choices(selected):[];
  openForm('new_appointment',patientField(id)+field('doctor_id','doctor','select',{value:selected?.id,options:state.doctors.map(d=>[d.id,`${d.name} · ${d.department_code?t('department.'+d.department_code):d.specialty}`])})+field('start_at','date','datetime-local',{value:selectedDate+'T'+(selected?.work_start||'09:00')})+field('duration_minutes','duration','number',{value:30,min:5,max:240,step:5})+field('service_id','service','select',{required:false,value:candidates[0]?.id,options:candidates.map(s=>[s.id,`${s.name} · ${money(s.price)}`])}),data=>api('appointments',data));
  dialog.querySelector('[name=doctor_id]').addEventListener('change',event=>{
    const doc=state.doctors.find(d=>d.id===Number(event.target.value)),select=dialog.querySelector('[name=service_id]');
    select.innerHTML=choices(doc).map(s=>`<option value="${s.id}">${esc(s.name)} · ${esc(money(s.price))}</option>`).join('')||`<option value="">— ${esc(t('select'))} —</option>`;
  });
}
async function openPatient(id) {
  const detail = await api('patients/' + id), p = detail.patient, a = detail.account;
  modalContext = {type:'patient',id}; dialog.className = 'wide';
  dialog.innerHTML = `<div class="dialog-heading"><div><span class="section-eyebrow">${esc(t('patient_card'))} · ${esc(p.chart_number)}</span><h2 id="dialog-title">${esc(p.name)}</h2></div><div class="row-actions">${isRole('admin','manager','reception', 'cashier')?button('edit','edit-patient',p.id,'table-btn'):''}${button('print','print','','table-btn','print')}<button class="icon-btn" data-action="close-dialog" aria-label="${esc(t('close'))}">${icon('close')}</button></div></div><div class="patient-detail"><div class="patient-facts"><span>${esc(t('phone'))}<strong>${esc(p.phone||'—')}</strong></span><span>${esc(t('birth_date'))}<strong>${dateText(p.birth_date)}</strong></span><span>${esc(t('sex'))}<strong>${esc(t(p.sex))}</strong></span><span>${esc(t('address'))}<strong>${esc(p.address||'—')}</strong></span><span class="allergy-fact">${esc(t('allergy'))}<strong>${esc(p.allergy||t('no_allergy'))}</strong></span></div><div class="patient-actions">${isRole('admin','manager','reception', 'cashier')?button('new_appointment','new-appointment',id,'secondary','calendar'):''}${isRole('admin','manager','cashier')?button('take_payment','new-payment',id,'primary','wallet')+(isRole('admin')?button('add_charge','new-charge',id,'secondary','plus'):''):''}</div>${a?`<section class="account-summary"><div><span>${esc(t('billed'))}</span><strong>${money(a.charges)}</strong></div><div><span>${esc(t('received'))}</span><strong>${money(a.paid)}</strong></div><div><span>${esc(t('debt'))}</span><strong class="negative">${money(a.debt)}</strong></div><div><span>${esc(t('credit'))}</span><strong class="positive">${money(a.credit)}</strong></div></section>${detail.pending_ward.length?`<p class="info-note">${esc(t('ward_estimate'))}: <strong>${money(detail.pending_ward.reduce((n,w)=>n+w.total,0))}</strong> · ${esc(t('pending_ward'))}</p>`:''}`:''}${detail.notes?`<h3>${esc(t('notes'))}</h3>${detail.notes.map(n=>`<article class="clinical-note"><div><strong>${esc(n.doctor_name)}</strong><small>${dateText(n.updated_at)}</small></div><dl><dt>${esc(t('complaint'))}</dt><dd>${esc(n.complaint)}</dd><dt>${esc(t('diagnosis'))}</dt><dd>${esc(n.diagnosis||'—')}</dd><dt>${esc(t('treatment'))}</dt><dd>${esc(n.treatment||'—')}</dd><dt>${esc(t('diet'))}</dt><dd>${esc(t(n.diet))}</dd></dl>${controls.noteVersions(n)}</article>`).join('') || empty()}`:''}<h3>${esc(t('visits'))}</h3>${table(['date','doctor','status','action'],detail.appointments.map(v=>`<tr><td>${dateText(v.start_at)} · ${timeText(v.start_at)}</td><td>${esc(v.doctor_name)}</td><td>${pill(v.status)}</td><td>${isRole('admin')||(isRole('doctor')&&v.doctor_id===session.user.id)?button('examination','visit-note',v.id,'table-btn'):''}</td></tr>`))}${detail.charges?`<h3>${esc(t('charges'))}</h3>${table(['date','service','amount'],detail.charges.map(c=>`<tr><td>${dateText(c.created_at)}</td><td>${esc(c.title)}${c.voided?`<small class="cell-small negative">${esc(t('voided'))} · ${esc(c.void_reason)}</small>`:''}</td><td>${money(c.amount)}${isRole('admin')&&!c.voided?button('void_charge','void-charge',c.id,'table-btn danger-text'):''}</td></tr>`))}`:''}</div>`;
  dialog.querySelector('.patient-detail').insertAdjacentHTML('afterbegin',`<div class="patient-print-heading"><img src="/logo.svg" alt="DiHome"><h2>${esc(state.settings.clinic_name)}</h2><p>${esc(state.settings.address)} · ${esc(state.settings.phone)}</p></div>`);
  dialog.querySelector('.patient-detail').insertAdjacentHTML('beforeend',operations.clinicalSections(detail)+(state.crm?crmUI.patientSection(detail):''));
  if (!dialog.open) dialog.showModal();
}
async function visitNote(id) {
  const a = state.appointments.find(x=>x.id===Number(id));
  const detail = await api('patients/'+a.patient_id), note = detail.notes?.find(n=>n.appointment_id===a.id);
  openForm('examination',`<div class="form-info full">${person(a.patient_name,a.chart_number)}<span>${esc(a.doctor_name)}</span></div>`+field('complaint','complaint','textarea',{value:note?.complaint||'',rows:4})+field('diagnosis','diagnosis','textarea',{value:note?.diagnosis||'',required:false})+field('treatment','treatment','textarea',{value:note?.treatment||'',required:false,rows:4})+dietField(note?.diet||'standard'),data=>api('notes',{...data,appointment_id:a.id}),{wide:true});
}
function newPayment(id) {
  let saved;
  const key = crypto.randomUUID(),p = state.patients.find(p=>p.id===Number(id));
  const doctorsFor=pid=>state.doctors.filter(d=>state.appointments.some(a=>a.patient_id===Number(pid)&&a.doctor_id===d.id&&a.status!=='cancelled')).map(d=>[d.id,d.name]);
  openForm('take_payment',patientField(id)+field('kind','kind','select',{options:(isRole('admin')?['payment','deposit','refund']:['payment','deposit']).map(k=>[k,t(k)])})+field('amount','amount','number',{value:p?.account?.debt||'',min:1,step:1})+field('method','method','select',{options:[['cash',t('cash')],['card',t('card')],['transfer',t('transfer_method')]]})+`<div class="full payment-doctor-field">${field('doctor_id','payment_doctor','select',{required:false,options:doctorsFor(id),hint:'payment_assignment_hint'})}</div>`,async data=>{ saved=await api('payments',{...data,request_id:key}); }, {afterSave:()=>receipt(saved.id),submit:'counter_save'});
  const syncAmount=()=>{const amount=dialog.querySelector('[name=amount]'),kind=dialog.querySelector('[name=kind]');amount.readOnly=isRole('cashier')&&kind.value==='payment';if(amount.readOnly)amount.value=state.patients.find(p=>p.id===Number(dialog.querySelector('[name=patient_id]').value))?.account?.debt||0;};
  syncAmount();dialog.querySelector('[name=kind]').addEventListener('change',syncAmount);
  dialog.querySelector('[name=patient_id]').addEventListener('change',event=>{syncAmount();dialog.querySelector('.payment-doctor-field').innerHTML=field('doctor_id','payment_doctor','select',{required:false,options:doctorsFor(event.target.value),hint:'payment_assignment_hint'});});
}
function newCharge(id) { openForm('add_charge',patientField(id)+field('title','service')+field('amount','amount','number',{min:1,step:1}),data=>api('charges',data)); }
function newReservation(id) {
  const end = new Date(Date.parse(state.today)+86400000).toISOString().slice(0,10);
  openForm('new_reservation',patientField()+bedField(id)+field('start_date','reservation_start','date',{value:state.today,min:state.today})+field('end_date','reservation_end','date',{value:end,min:end}),data=>api('reservations',data));
}
function newAdmission(reservation) {
  openForm('admit',patientField(reservation?.patient_id)+bedField(reservation?.bed_id,true)+field('start_date','start_date','date',{value:state.today,max:state.today})+dietField('auto',true),data=>api('admissions',{...data,diet:data.diet==='auto'?undefined:data.diet,...(reservation?{reservation_id:reservation.id}:{})}));
}
function transfer(id) { openForm('transfer',bedField('',true)+field('date','date','date',{value:state.today,max:state.today}),data=>api('admissions/transfer',{...data,admission_id:Number(id)})); }
function discharge(id) {
  const a = state.admissions.find(a=>a.id===Number(id));
  openForm('discharge',`<div class="full discharge-info"><strong>${esc(a.patient_name)}</strong><p>${esc(t('ward_estimate'))}: <b>${money(a.estimate.total)}</b></p><small>${esc(t('discharge_preview'))}</small></div>`+field('date','end_date','date',{value:state.today,max:state.today,min:a.start_date})+(isRole('admin','manager')?field('allow_debt','allow_debt','checkbox',{required:false,full:true}):''),data=>api('admissions/discharge',{...data,admission_id:a.id,allow_debt:data.allow_debt==='1'}));
}
function newExpense() { const requestKey=crypto.randomUUID();openForm(isRole('admin')?'new_expense':'request_expense',field('title','title')+field('category','category','select',{options:['utilities','salary','rent','maintenance','other_expense'].map(k=>[k,t(k)])})+field('amount','amount','number',{min:1,step:1})+field('date','date','date',{value:state.today})+field('method','method','select',{options:[['cash',t('cash')],['card',t('card')],['transfer',t('transfer_method')]]})+(!isRole('admin')?field('reason','reason','textarea'):''),data=>isRole('admin')?api('expenses',data):api('approvals',{type:'expense',payload:{title:data.title,category:data.category,amount:Number(data.amount),date:data.date,method:data.method},reason:data.reason,request_id:requestKey})); }
function newStockItem() { openForm('add_item',field('name','item_name')+field('category','category','select',{options:(isRole('kitchen')?['food']:['food','medicine','supplies']).map(k=>[k,t(k)])})+field('unit','unit','select',{options:['kg','litre','piece'].map(k=>[k,t(k)])})+field('minimum','minimum','number',{value:0,min:0,step:0.001}),data=>api('stock/items',data)); }
function receiveStock() { openForm('receive_stock',field('item_id','item_name','select',{options:stockOptions()})+field('quantity','quantity','number',{min:0.001,step:0.001})+field('unit_cost','unit_cost','number',{min:1,step:1})+field('supplier','supplier','text',{required:false}),data=>api('stock/receive',data)); }
function issueStock() { openForm('issue_stock',field('item_id','item_name','select',{options:stockOptions()})+field('quantity','quantity','number',{min:0.001,step:0.001})+field('reason','reason')+(state.patients?field('patient_id','optional_patient','select',{required:false,options:patientOptions()})+field('sale_price','sale_price','number',{required:false,min:0,step:1,value:0}):''),data=>api('stock/issue',data)); }
function ingredientRow() { return `<div class="ingredient-row">${field('ingredient','ingredient','select',{options:stockOptions(true)})}${field('quantity','quantity','number',{min:0.001,step:0.001})}<button type="button" class="icon-btn" data-action="remove-ingredient" aria-label="${esc(t('remove'))}">${icon('close')}</button></div>`; }
function newRecipe() {
  openForm('new_recipe',field('name','recipe_name')+dietField()+`<div class="full"><h3>${esc(t('ingredients'))}</h3><div id="ingredient-rows">${ingredientRow()}</div>${button('add_ingredient','add-ingredient','','secondary','plus')}</div>`,(data,form)=>api('recipes',{name:data.name,diet:data.diet,ingredients:[...form.querySelectorAll('.ingredient-row')].map(row=>({item_id:row.querySelector('[name=ingredient]').value,quantity:row.querySelector('[name=quantity]').value}))}),{wide:true});
}
function cook(id) { const recipe = state.recipes.find(r=>r.id===Number(id)), key=crypto.randomUUID(); openForm('cook',`<div class="full form-info"><strong>${esc(recipe.name)}</strong>${pill(recipe.diet,'gray')}</div>`+field('portions','portions','number',{value:state.diets.find(d=>d.diet===recipe.diet)?.count||1,min:1,max:10000,step:1}),data=>api('kitchen/cook',{...data,recipe_id:recipe.id,request_id:key})); }
function newBed() { openForm('new_bed',field('ward','ward')+field('name','bed_name')+field('daily_rate','daily_rate','number',{value:200000,min:0,step:1}),data=>api('beds',data)); }
function newService(id) {
  const s=[...state.services,...(state.service_drafts||[])].find(s=>s.id===Number(id)),draft=s?.active===0&&s?.source_status==='unconfirmed';
  openForm(draft?'confirm_service_price':s?'edit':'add_service',field('name','service','text',{value:s?.name})+field('price','amount','number',{value:draft?'':s?.price,min:draft?1:0,step:1})+field('department_code','department','select',{value:s?.department_code,required:false,options:state.departments.map(d=>[d.code,t('department.'+d.code)])})+field('kind','kind','select',{value:s?.kind||'consultation',options:['consultation','procedure','laboratory','diagnostic'].map(k=>[k,t(k)])}),data=>api('services',{...data,...(s?{id:s.id}:{})}));
}
function newUser() {
  openForm('add_staff',field('name','name')+field('username','username')+field('role','role','select',{options:(counterOnly?['cashier','doctor']:['doctor','nurse','cashier','kitchen','laboratory','diagnostics','manager','admin']).map(k=>[k,t(counterOnly&&k==='doctor'?'doctor_directory':k)])})+field('department_code','department','select',{required:false,options:state.departments.map(d=>[d.code,t('department.'+d.code)])})+field('specialty','specialty','text',{required:false})+field('password','password','password',{required:!counterOnly})+(counterOnly?`<p class="info-note full">${esc(t('counter_staff_hint'))}</p>`:''),data=>api('users',data));
}
function passwordChange() { openForm('password_change',field('current_password','current_password','password')+field('password','new_password','password'),data=>api('password',data)); }
async function receipt(id) { await operations.receipt(id); }

document.addEventListener('click', async event => {
  const target = event.target.closest('[data-action]'); if (!target) return;
  const action=target.dataset.action,id=target.dataset.id;
  try {
    if(restrictedAction(action)){toast(t('err.forbidden'),true);return;}
    if(action==='finish-visit'){await api('appointments/status',{id:Number(id),status:'completed'});await refresh();toast(t('saved'));return;}
    if(action==='close-dialog') {dialog.close();modalContext=null;return;}
    if(action==='demo-account') {$('#username').value=id;$('#password').value='Demo2026!';document.querySelectorAll('.demo-account').forEach(b=>b.classList.toggle('selected',b.dataset.id===id));return;}
  if(action==='logout') {await api('logout',{});session=null;state=null;selectedDate='';reportFrom='';reportTo='';reportData=null;dialog.close();loginView();window.scrollTo(0,0);return;}
    if(action==='menu') {document.querySelector('.sidebar').classList.toggle('mobile-open');return;}
    if(action==='alerts') {navigate('stock');return;}
    if(action==='refresh') {target.disabled=true;await refresh();return;}
    if(action==='print') {window.print();return;}
    if(action==='book-doctor'){newAppointment('',id);return;}
    if(await crmUI.handle(action,id,target))return;
    if(await controls.handle(action,id,target))return;
    if(await operations.handle(action,id,target))return;
    const actions = {'new-patient':newPatient,'edit-patient':()=>editPatient(id),'edit-bed':()=>editBed(id),'new-appointment':()=>newAppointment(id),'open-patient':()=>openPatient(id),'visit-note':()=>visitNote(id),'new-payment':()=>newPayment(id),'new-charge':()=>newCharge(id),'new-reservation':()=>newReservation(id),'new-admission':()=>newAdmission(),'admit-reservation':()=>newAdmission(state.reservations.find(r=>r.id===Number(id))),'new-bed':newBed,'transfer':()=>transfer(id),'discharge':()=>discharge(id),'new-expense':newExpense,'new-stock-item':newStockItem,'receive-stock':receiveStock,'issue-stock':issueStock,'new-recipe':newRecipe,'cook':()=>cook(id),'new-user':newUser,'new-service':()=>newService(),'edit-service':()=>newService(id),'password':passwordChange,'receipt':()=>receipt(id)};
    if(actions[action]) return await actions[action]();
    if(action==='add-ingredient') {$('#ingredient-rows').insertAdjacentHTML('beforeend',ingredientRow());return;}
    if(action==='remove-ingredient') {if(document.querySelectorAll('.ingredient-row').length>1)target.closest('.ingredient-row').remove();return;}
    if(action==='cancel-reservation') {await api('reservations/cancel',{id:Number(id)});await refresh();toast(t('saved'));return;}
    if(action==='backup') {target.disabled=true;await api('backup',{});await refresh();toast(t('saved'));return;}
  } catch(error) {toast(error.message,true);target.disabled=false;}
});
document.addEventListener('change', async event => {
  if(event.target.matches('[data-language]')) {
    locale=saveLocale(event.target.value);const context=modalContext;
    if(dialog.open)dialog.close();render();
    if(context?.type==='patient')await openPatient(context.id);if(context?.type==='receipt')await receipt(context.id);if(context?.type==='order')await operations.openOrder(context.id);return;
  }
  if(event.target.id==='schedule-date') {selectedDate=event.target.value;renderMain();}
  if(event.target.id==='doctor-filter') {doctorFilter=event.target.value;renderMain();}
});
document.addEventListener('input',event=>{
  if(event.target.id==='global-search') {query=event.target.value;if(!['patients','visits'].includes(page)){page='patients';history.replaceState(null,'','#patients');document.querySelectorAll('.nav-item').forEach(a=>a.classList.toggle('active',a.hash==='#patients'));}renderMain();}
});
document.addEventListener('submit',async event=>{
  if(event.target.id==='settings-form') {event.preventDefault();const btn=event.target.querySelector('[type=submit]');btn.disabled=true;try{await api('settings',Object.fromEntries(new FormData(event.target)));await refresh();toast(t('saved'));}catch(error){toast(error.message,true);btn.disabled=false;}}
  if(event.target.id==='report-form') {event.preventDefault();const data=Object.fromEntries(new FormData(event.target));reportFrom=data.from;reportTo=data.to;try{reportData=await api(`reports?from=${reportFrom}&to=${reportTo}`);renderMain();}catch(error){toast(error.message,true);}}
});
window.addEventListener('hashchange',()=>{query='';render();window.scrollTo(0,0);});
dialog.addEventListener('close',()=>{modalContext=null;});
function firstPasswordView() {
  helpUI.sync(null);
  state=null;document.title='DiHome · '+t('first_password_title');
  app.innerHTML=`<div class="password-setup"><a class="brand" href="#"><img class="brand-logo" src="/logo.svg" alt="DiHome"><span>DiHome</span></a><section class="panel"><div class="login-top">${languageSelect()}</div><h1>${esc(t('first_password_title'))}</h1><p>${esc(session.user.name)} · <code>${esc(session.user.username)}</code></p><p class="info-note">${esc(t('first_password_hint'))}</p><form id="first-password-form">${field('current_password','temporary_password','password')}${field('password','new_password','password',{minlength:12})}${field('confirmation','confirm_password','password')}<div class="form-error" role="alert" hidden></div><button type="submit" class="btn primary">${esc(t('save'))}</button>${button('logout','logout')}</form></section></div>`;
  document.querySelector('#first-password-form').addEventListener('submit',async event=>{
    event.preventDefault();const form=event.currentTarget,data=Object.fromEntries(new FormData(form)),errorBox=form.querySelector('.form-error'),submit=form.querySelector('[type=submit]');
    if(data.password!==data.confirmation){errorBox.textContent=t('password_mismatch');errorBox.hidden=false;return;}
    submit.disabled=true;try{await api('password',data);session=await api('session');await refresh();}catch(error){errorBox.textContent=error.message;errorBox.hidden=false;submit.disabled=false;}
  });
}
function telegramLoginView(){
 helpUI.sync(null);
 const token=new URLSearchParams(location.search).get('token');
 app.innerHTML=`<div class="password-setup"><a class="brand" href="/"><img class="brand-logo" src="/logo.svg" alt="DiHome"><span>DiHome</span></a><section class="panel"><h1>${esc(t('telegram_login'))}</h1><p class="info-note">${esc(t('telegram_login_hint'))}</p><form id="telegram-login-form"><div class="form-error" role="alert" hidden></div><button type="submit" class="btn primary">${esc(t('sign_in'))}</button></form></section></div>`;
 $('#telegram-login-form').addEventListener('submit',async event=>{event.preventDefault();const form=event.currentTarget,submit=form.querySelector('[type=submit]');submit.disabled=true;try{session=await api('telegram/login',{token});history.replaceState(null,'','/#dashboard');await refresh();}catch(error){form.querySelector('.form-error').textContent=error.message;form.querySelector('.form-error').hidden=false;submit.disabled=false;}});
}
async function boot() {try{const health=await api('health');personalAccounts=health.personal_accounts;productionMode=health.demo===false;counterOnly=health.counter_only===true;if(location.pathname==='/telegram-login'){telegramLoginView();return;}session=await api('session');await refresh();}catch(error){session=null;loginView();if(error.code!=='authentication_required')toast(error.message,true);}}
const helpUI=createHelpUI({api,t,esc});
const crmUI=createCrmUI({showReceipt:receipt,t,esc,icon,button,table,field,openForm,api,refresh,toast,dialog,money,dateText,timeText,person,metric,state:()=>state,locale:()=>locale,query:()=>query,renderMain:()=>renderMain(),legacyDashboard:()=>dashboardView()});
const controls=createControls({t,esc,button,table,field,openForm,api,refresh,toast,dialog,money,dateText,timeText,state:()=>state,renderAudit:()=>renderMain()});
const operations=createOperations({t,esc,icon,button,table,pill,field,openForm,api,refresh,toast,dialog,money,dateText,timeText,person,openVisitNote:visitNote,state:()=>state,locale:()=>locale,modalContext:value=>{modalContext=value;}});
await boot();
let autoRefreshing=false;
setInterval(async()=>{if((page==='audit'&&state?.audit?.length>100)||!session||!state||dialog.open||document.hidden||autoRefreshing||document.activeElement?.matches('input,select,textarea'))return;autoRefreshing=true;try{const next=await api('state');state=next;session.user=state.user;renderMain();}catch(error){if(error.status===401){session=null;state=null;loginView();}}finally{autoRefreshing=false;}},20000);
