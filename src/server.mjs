import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { loadEnvFile } from 'node:process';
import { TelegramBridge } from './telegram.mjs';
import {HelpAssistant} from './help.mjs';
import { promisify } from 'node:util';
import { readFile, stat } from 'node:fs/promises';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, extname, join, resolve } from 'node:path';
import { Clinic, ClinicError, fail, permit, roles } from './clinic.mjs';
import { receiptMarkup, orderMarkup, prescriptionMarkup, queueMarkup, printPage } from '../public/documents.mjs';
import { exportCrmXlsx } from './crm-export.mjs';
import { languages } from '../public/i18n.mjs';
import { CameraMonitor } from './camera.mjs';
import { AgentPoller } from './agent-poller.mjs';
import {CashMonitor} from './cash-ai.mjs';
import {CashVision} from './cash-vision.mjs';

const scrypt = promisify(scryptCallback);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
if(existsSync(join(root,'.env')))loadEnvFile(join(root,'.env'));
const publicDir = join(root, 'public');
const cashRoles = ['admin', 'manager', 'cashier'];
const allClinical = ['admin', 'manager', 'reception', 'doctor', 'nurse', 'cashier','laboratory','diagnostics'];
const publicFiles = new Set(['/', '/telegram-login', '/index.html', '/app.mjs', '/operations-ui.mjs','/control-ui.mjs','/help.css','/help-ui.mjs','/help-i18n.mjs','/crm.css','/crm-ui.mjs','/crm-i18n.mjs','/i18n.mjs', '/clinical-i18n.mjs','/documents.mjs','/print.mjs','/print.css','/style.css', '/icon.svg','/logo.svg']);

publicFiles.add('/camera-ui.mjs');
publicFiles.add('/camera.css');
publicFiles.add('/cash-ui.mjs');
async function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) fail('password_length');
  const salt = randomBytes(16).toString('hex');
  return salt + ':' + Buffer.from(await scrypt(password, salt, 64)).toString('hex');
}
async function checkPassword(password, encoded) {
  if (typeof password !== 'string' || password.length > 128 || !encoded) return false;
  const [salt, hash] = encoded.split(':');
  const actual = Buffer.from(await scrypt(password, salt, 64)), expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
async function body(req) {
  const parts = []; let length = 0;
  for await (const part of req) { length += part.length; if (length > 256000) fail('body_too_large', 413); parts.push(part); }
  let data;
  try { data = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch { fail('invalid_json'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) fail('invalid_json');
  return data;
}
function csv(rows) {
  if (!rows.length) return '\uFEFF';
  const keys = Object.keys(rows[0]);
  const cell = value => { let s = String(value ?? ''); if (/^[=+\-@\t\r\n]/.test(s)) s = "'" + s; return '"' + s.replaceAll('"', '""') + '"'; };
  return '\uFEFF' + [keys, ...rows.map(r => keys.map(k => r[k]))].map(row => row.map(cell).join(',')).join('\r\n');
}

export const defaultDatabaseFile = (production, configured=process.env.CLINIC_DB_FILE) => resolve(root, configured || join('data',production?'clinic-live.sqlite':'clinic.sqlite'));
export async function createApp({ production = false, file = defaultDatabaseFile(production), seed = !production, now, backupDir = join(root, 'backups', production ? 'live' : ''),telegramOptions,helpOptions, ownerPassword = process.env.CLINIC_OWNER_PASSWORD } = {}) {
  if (production && seed) throw new Error('Production cannot seed demo data.');
  const newDatabase = file === ':memory:' || !existsSync(file);
  if (production && newDatabase && (typeof ownerPassword !== 'string' || ownerPassword.length < 12 || ownerPassword.length > 128 || ownerPassword === 'Demo2026!')) {
    throw new Error('First production start requires CLINIC_OWNER_PASSWORD (12–128 characters, not the demo password).');
  }
  if (production && !newDatabase) {
    const probe = new DatabaseSync(file, {readOnly:true});
    try {
      const settingsExist = probe.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='settings'").get();
      if (!settingsExist || probe.prepare("SELECT value FROM settings WHERE key='production_initialized'").get()?.value !== '1')
        throw new Error('Existing database is not initialized for production. Keep it intact and use a new live database.');
    } finally { probe.close(); }
  }
  const clinic = new Clinic({ file, seed, now, production });
  const camera = new CameraMonitor(clinic);
  const agentPoller = new AgentPoller(camera);
  const cashAI=new CashMonitor(clinic,camera);
  const cashVision=new CashVision(cashAI,{secretPath:file===':memory:'?null:join(dirname(resolve(file)),'private','cash-ai-secrets.json')});
  camera.onEvent=event=>cashAI.enqueue(event);
  const live = clinic.get("SELECT value FROM settings WHERE key='production_initialized'")?.value === '1';
  if (production && !live) {
    if (!newDatabase) { clinic.close(); throw new Error('Existing database is not initialized for production. Keep it intact and use a new live database.'); }
    const encoded = await hashPassword(ownerPassword);
    clinic.tx(() => {
      clinic.run("DELETE FROM services WHERE source_status='demo'");
      clinic.run("UPDATE users SET password_hash=?,active=1,must_change_password=0 WHERE username='admin'", encoded);
      clinic.run("UPDATE services SET active=0,source_status='unconfirmed'");
      clinic.run("INSERT INTO settings(key,value) VALUES('production_initialized','1'),('accounts_personalized','1')");
    });
  }
  if (seed) {
    const password = process.env.CLINIC_DEMO_PASSWORD || 'Demo2026!';
    // Each user gets their own salt. These credentials are for a local demo only.
    for (const u of clinic.all('SELECT id FROM users WHERE password_hash IS NULL')) clinic.run('UPDATE users SET password_hash=? WHERE id=?', await hashPassword(password), u.id);
  }
  const telegram=new TelegramBridge(clinic,telegramOptions);
  const help=new HelpAssistant(clinic,helpOptions);
  const attempts = new Map();
  const sessionCookie = value => `shifo_session=${value}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${value ? 28800 : 0}${process.env.COOKIE_SECURE === '1' ? '; Secure' : ''}`;
  const safeUser = user => ({ id: user.id, name: user.name, username: user.username, role: user.role, specialty: user.specialty,department_code:user.department_code,must_change_password:user.must_change_password||0 });

  function buildState(user) {
    const today = clinic.today();
    const state = { telegram:telegram.status(user),user: safeUser(user), today, settings: Object.fromEntries(clinic.all('SELECT key,value FROM settings WHERE key!=?', 'demo_seeded').map(s => [s.key, s.value])), diets: clinic.all("SELECT diet,COUNT(*) count FROM admissions WHERE status='active' GROUP BY diet") };
    if(allClinical.includes(user.role)&&!['laboratory','diagnostics'].includes(user.role))state.crm=clinic.crmState(user);
    if(user.role==='admin')state.camera_summary=camera.summary();
    state.departments=clinic.all("SELECT d.*,(SELECT COUNT(*) FROM services s WHERE s.department_code=d.code AND s.active=0 AND s.source_status='unconfirmed') pending_services FROM departments d ORDER BY d.name");
    if(user.role==='admin') state.service_drafts=clinic.all("SELECT * FROM services WHERE active=0 AND source_status='unconfirmed' ORDER BY name");
    if (allClinical.includes(user.role)) {
      state.doctors = clinic.all("SELECT id,name,specialty,department_code,source_status,work_start,work_end,work_days FROM users WHERE role='doctor' AND active=1");
      state.operators=clinic.all("SELECT id,name,role,department_code,source_status,work_start,work_end,work_days FROM users WHERE role IN ('laboratory','diagnostics') AND active=1");
      state.services = user.role==='doctor'?clinic.doctorCatalog(user.id).filter(s=>s.enabled):clinic.all('SELECT * FROM services WHERE active=1');
      const ownClause = user.role === 'doctor' ? ' WHERE a.doctor_id=?' : '';
      state.appointments = clinic.all(`SELECT a.*,p.name patient_name,p.chart_number,p.phone,u.name doctor_name,u.specialty FROM appointments a JOIN patients p ON p.id=a.patient_id JOIN users u ON u.id=a.doctor_id${ownClause} ORDER BY a.start_at DESC LIMIT 1000`, ...(user.role === 'doctor' ? [user.id] : []));
      state.patients = user.role === 'doctor' ? clinic.all('SELECT DISTINCT p.* FROM patients p JOIN appointments a ON a.patient_id=p.id WHERE a.doctor_id=? ORDER BY p.id DESC', user.id) : clinic.all('SELECT * FROM patients ORDER BY id DESC LIMIT 3000');
      if(['laboratory','diagnostics'].includes(user.role)){
        const kind=user.role==='laboratory'?'laboratory':'diagnostic';
        state.patients=clinic.all('SELECT DISTINCT p.* FROM patients p JOIN clinical_orders o ON o.patient_id=p.id WHERE o.kind=? AND (o.assigned_to IS NULL OR o.assigned_to=?) ORDER BY p.id DESC',kind,user.id);
        state.appointments=[];
      }
      let orderWhere='',orderParams=[];
      if(user.role==='doctor'){orderWhere=' WHERE EXISTS(SELECT 1 FROM appointments a WHERE a.patient_id=o.patient_id AND a.doctor_id=?)';orderParams=[user.id];}
      if(['laboratory','diagnostics'].includes(user.role)){orderWhere=' WHERE o.kind=? AND (o.assigned_to IS NULL OR o.assigned_to=?)';orderParams=[user.role==='laboratory'?'laboratory':'diagnostic',user.id];}
      state.orders=clinic.all(`SELECT o.id,o.number,o.patient_id,o.service_id,o.kind,o.status,o.ordered_by,o.assigned_to,o.created_at,p.name patient_name,p.chart_number,s.name service_name,u.name ordered_by_name FROM clinical_orders o JOIN patients p ON p.id=o.patient_id JOIN services s ON s.id=o.service_id JOIN users u ON u.id=o.ordered_by${orderWhere} ORDER BY o.id DESC LIMIT 1000`,...orderParams);
      if(user.role==='doctor')state.patients=state.patients.map(p=>({...p,account:clinic.doctorAccount(p.id,user.id)}));
      if (['admin', 'manager', 'reception', 'cashier'].includes(user.role)) state.patients = state.patients.map(p => ({ ...p, account: clinic.account(p.id) }));
      if (['admin', 'manager', 'reception', 'cashier', 'nurse'].includes(user.role)) {
        state.beds = clinic.all('SELECT * FROM beds WHERE active=1 ORDER BY ward,name');
        state.reservations = clinic.all("SELECT r.*,p.name patient_name,b.name bed_name,b.ward FROM reservations r JOIN patients p ON p.id=r.patient_id JOIN beds b ON b.id=r.bed_id WHERE r.status='reserved' ORDER BY r.start_date");
        state.admissions = clinic.all("SELECT a.*,p.name patient_name,p.chart_number,b.name bed_name,b.ward FROM admissions a JOIN patients p ON p.id=a.patient_id JOIN beds b ON b.id=a.bed_id WHERE a.status='active' ORDER BY a.start_date").map(a => ({ ...a, estimate: clinic.stayEstimate(a.id) }));
      }
    }
    if (['admin', 'manager', 'nurse', 'kitchen'].includes(user.role)) {
      state.stock = clinic.all('SELECT * FROM stock_items' + (user.role === 'kitchen' ? " WHERE category='food'" : '') + ' ORDER BY category,name');
      state.stock_moves = clinic.all(`SELECT m.*,i.name item_name,i.unit FROM stock_moves m JOIN stock_items i ON i.id=m.item_id${user.role === 'kitchen' ? " WHERE i.category='food'" : ''} ORDER BY m.id DESC LIMIT 50`);
    }
    if (['admin', 'manager', 'kitchen'].includes(user.role)) {
      state.recipes = clinic.all('SELECT * FROM recipes ORDER BY name').map(r => ({ ...r, ingredients: clinic.all('SELECT ri.*,s.name,s.unit,s.unit_cost,s.quantity available FROM recipe_items ri JOIN stock_items s ON s.id=ri.item_id WHERE ri.recipe_id=?', r.id) }));
      state.productions = clinic.all('SELECT p.*,r.name recipe_name FROM productions p JOIN recipes r ON r.id=p.recipe_id ORDER BY p.id DESC LIMIT 50');
    }
    if (cashRoles.includes(user.role)) {
      state.report = clinic.report(today, today);
      state.payments = clinic.all('SELECT t.*,p.name patient_name,p.chart_number FROM payments t JOIN patients p ON p.id=t.patient_id ORDER BY t.id DESC LIMIT 200');
      state.expenses = clinic.all('SELECT * FROM expenses ORDER BY date DESC,id DESC LIMIT 200');
      state.shifts=clinic.all(`SELECT s.*,u.name cashier_name FROM cash_shifts s JOIN users u ON u.id=s.actor_id${user.role==='cashier'?' WHERE s.actor_id=?':''} ORDER BY s.id DESC LIMIT 100`,...(user.role==='cashier'?[user.id]:[])).map(s=>clinic.shiftDetail(s.id,user));
      state.active_shift=state.shifts.find(s=>s.actor_id===user.id&&s.status==='open')||null;
    }
    if (['admin', 'manager'].includes(user.role)) {
      state.users = clinic.all('SELECT id,username,name,role,specialty,active,department_code,source_status,work_start,work_end,work_days FROM users ORDER BY id');
      state.audit = clinic.all('SELECT * FROM audit ORDER BY id DESC LIMIT 100');state.audit_total=clinic.get('SELECT COUNT(*) n FROM audit').n;
    }
    if(cashRoles.includes(user.role))state.approvals=clinic.all(`SELECT a.*,u.name requested_by_name,r.name reviewed_by_name FROM approval_requests a JOIN users u ON u.id=a.requested_by LEFT JOIN users r ON r.id=a.reviewed_by${user.role==='admin'?'':' WHERE a.requested_by=?'} ORDER BY a.id DESC LIMIT 300`,...(user.role==='admin'?[]:[user.id])).map(a=>({...a,payload:JSON.parse(a.payload)}));
    if (user.role === 'admin') state.backups = existsSync(backupDir) ? readdirSync(backupDir).filter(f => /^clinic-[\dTZ-]+\.sqlite$/.test(f)).sort().reverse().slice(0, 30) : [];
    return state;
  }

  const server = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
    res.setHeader('Cache-Control', 'no-store');
    const send = (status, data) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(data)); };
    try {
      const protocol=process.env.CLINIC_TRUST_PROXY==='1'&&req.headers['x-forwarded-proto']==='https'?'https':'http';
      const url = new URL(req.url, protocol+'://' + (req.headers.host || 'localhost'));
      const path = url.pathname;
      if(['/api/camera/events','/api/camera/live-events'].includes(path)&&req.method==='POST'){
        if(req.headers.origin)fail('forbidden',403);
        if(!String(req.headers['content-type']||'').startsWith('application/json'))fail('json_required',415);
        camera.authenticate(req.headers.authorization);
        let event=await body(req);
        if(path==='/api/camera/live-events'){
          if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))fail('forbidden',403);
          const prior=clinic.get('SELECT occurred_at FROM camera_events WHERE event_id=?',String(event.event_id||''));
          event={camera_id:event.camera_id,event_id:event.event_id,type:'person',occurred_at:prior?.occurred_at||clinic.stamp()};
        }
        const result=camera.ingest(event);return send(result.duplicate?200:201,result);
      }
      if (req.method === 'GET' && path === '/api/health') return send(200, { ok: true, application: 'DiHome Medical Hospital', demo: !production,personal_accounts:clinic.get("SELECT value FROM settings WHERE key='accounts_personalized'")?.value==='1' });
      if (!path.startsWith('/api/')) {
        if (req.method !== 'GET' || !publicFiles.has(path)) fail('not_found', 404);
        const target = join(publicDir, path === '/'||path==='/telegram-login' ? 'index.html' : path.slice(1));
        if (!existsSync(target)) fail('not_found', 404);
        const mime = { '.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
        res.writeHead(200, { 'Content-Type': mime[extname(target)] || 'application/octet-stream' }); res.end(await readFile(target)); return;
      }
      if (!['GET', 'POST'].includes(req.method)) fail('method_not_allowed', 405);
      if (req.method === 'POST') {
        if (req.headers.origin && req.headers.origin !== url.origin) fail('forbidden', 403);
        if (!String(req.headers['content-type'] || '').startsWith('application/json')) fail('json_required', 415);
      }
      if (path === '/api/login' && req.method === 'POST') {
        const data = await body(req), username = String(data.username || '').toLowerCase().trim().slice(0, 80);
        const key = req.socket.remoteAddress + ':' + username;
        const time = Date.now(), prior = attempts.get(key);
        if (prior && prior.until > time && prior.count >= 8) fail('too_many_attempts', 429);
        const user = clinic.get('SELECT * FROM users WHERE username=? AND active=1', username);
        // Equal work for unknown usernames reduces account enumeration differences.
        const dummy = clinic.get("SELECT password_hash FROM users WHERE username='admin'")?.password_hash;
        const valid = await checkPassword(data.password, user?.password_hash || dummy);
        if (!user || !valid) {
          attempts.set(key, { count: (prior?.until > time ? prior.count : 0) + 1, until: time + 600000 });
          if (attempts.size > 1000) for (const [k, v] of attempts) if (v.until < time) attempts.delete(k);
          fail('invalid_credentials', 401);
        }
        attempts.delete(key);
        clinic.run('DELETE FROM sessions WHERE expires_at<?', clinic.stamp());
        const token = randomBytes(32).toString('hex'), csrf = randomBytes(24).toString('hex');
        clinic.run('INSERT INTO sessions VALUES(?,?,?,?)', token, user.id, csrf, new Date(+clinic.now() + 8 * 3600000).toISOString());
        clinic.audit(user, 'auth.login', user.id);
        res.setHeader('Set-Cookie', sessionCookie(token)); return send(200, { user: safeUser(user), csrf });
      }
      if(path==='/api/telegram/login'&&req.method==='POST'){const data=await body(req);const user=telegram.consumeLogin(data.token);clinic.run('DELETE FROM sessions WHERE expires_at<?',clinic.stamp());const sessionToken=randomBytes(32).toString('hex'),csrf=randomBytes(24).toString('hex');clinic.tx(()=>{clinic.run('INSERT INTO sessions VALUES(?,?,?,?)',sessionToken,user.id,csrf,new Date(+clinic.now()+8*3600000).toISOString());clinic.run('INSERT INTO telegram_sessions VALUES(?,?)',sessionToken,user.id);clinic.audit(user,'auth.login',user.id,{method:'telegram'});});res.setHeader('Set-Cookie',sessionCookie(sessionToken));return send(200,{user:safeUser(user),csrf});}
      const token = /(?:^|;\s*)shifo_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1];
      const session = token ? clinic.get('SELECT s.*,u.name,u.username,u.role,u.specialty,u.department_code,u.must_change_password FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND u.active=1 AND s.expires_at>?', token, clinic.stamp()) : null;
      if (!session) fail('authentication_required', 401);
      const user = { ...session, id: session.user_id };
      if (req.method === 'POST' && req.headers['x-csrf-token'] !== session.csrf) fail('forbidden', 403);
      if(user.must_change_password&&!['/api/session','/api/password','/api/logout'].includes(path))fail('password_change_required',403);
      if (req.method === 'GET') {
        if(path==='/api/cash-ai')return send(200,{...cashAI.state(user),credentials:cashVision.credentials()});
        if(path==='/api/cash-ai/snapshot'){
          permit(user,['admin']);const bytes=await cashVision.snapshot(String(url.searchParams.get('camera_id')||''));
          res.writeHead(200,{'Content-Type':'image/jpeg'});res.end(bytes);return;
        }
        if(path==='/api/camera')return send(200,{...camera.list(user,Object.fromEntries(url.searchParams)),polling:{enabled:agentPoller.enabled,error:agentPoller.lastError||''}});
        if(path==='/api/camera/export'){
          const data=camera.list(user,Object.fromEntries(url.searchParams));
          res.writeHead(200,{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="dihome-camera.csv"'});
          res.end(csv(data.events.map(({candidates,assessment,...e})=>({...e,candidate_count:candidates.length,registration_assessment:assessment?.code||'',registration_message:assessment?.message||'',registration_count:assessment?.registrations??'',window_from:assessment?.window_from||'',window_to:assessment?.window_to||''}))));return;
        }
        const locale=languages.some(([code])=>code===url.searchParams.get('lang'))?url.searchParams.get('lang'):'uz-Latn';
        const paper=['58','80','A4'].includes(url.searchParams.get('paper'))?url.searchParams.get('paper'):'80';
        const settings=()=>Object.fromEntries(clinic.all('SELECT key,value FROM settings').map(r=>[r.key,r.value]));
        const html=(markup,title,defaultPaper=paper)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(printPage(markup,{locale,paper:defaultPaper,title}));};
        const receiptMatch=/^\/api\/receipts\/(\d+)(\/print)?$/.exec(path);
        if(receiptMatch){const receipt=clinic.receipt(Number(receiptMatch[1]),user);if(receiptMatch[2])return html(receiptMarkup(receipt,locale),receipt.number);return send(200,receipt);}
        const orderMatch=/^\/api\/orders\/(\d+)(\/print)?$/.exec(path);
        if(orderMatch){const order=clinic.orderDetail(Number(orderMatch[1]),user);if(orderMatch[2]){permit(user,['admin','doctor','nurse','laboratory','diagnostics']);return html(orderMarkup(order,settings(),locale),order.number,'A4');}return send(200,order);}
        const rxMatch=/^\/api\/prescriptions\/(\d+)(\/print)?$/.exec(path);
        if(rxMatch){permit(user,['admin','doctor','nurse']);const rx=clinic.get('SELECT p.*,u.name doctor_name FROM prescriptions p JOIN users u ON u.id=p.doctor_id WHERE p.id=?',Number(rxMatch[1]));if(!rx)fail('not_found',404);const p=clinic.clinicalPatient(rx.patient_id,user);rx.medicines=JSON.parse(rx.medicines);if(rxMatch[2])return html(prescriptionMarkup(rx,p,settings(),locale),'DH-RX-'+rx.id,'A4');return send(200,rx);}
        const ticketMatch=/^\/api\/appointments\/(\d+)\/ticket$/.exec(path);
        if(ticketMatch){permit(user,allClinical);const a=clinic.get('SELECT a.*,p.name patient_name,p.chart_number,u.name doctor_name FROM appointments a JOIN patients p ON p.id=a.patient_id JOIN users u ON u.id=a.doctor_id WHERE a.id=?',Number(ticketMatch[1]));if(!a)fail('not_found',404);if(user.role==='doctor'&&a.doctor_id!==user.id)fail('forbidden',403);if(['laboratory','diagnostics'].includes(user.role))fail('forbidden',403);return html(queueMarkup(a,settings(),locale),'DiHome '+a.id);}
        const shiftMatch=/^\/api\/shifts\/(\d+)$/.exec(path);
        if(shiftMatch)return send(200,clinic.shiftDetail(Number(shiftMatch[1]),user));
        const crmVisitMatch=/^\/api\/crm\/visits\/(\d+)$/.exec(path);if(crmVisitMatch)return send(200,clinic.crmVisit(crmVisitMatch[1],user));
        if(path==='/api/crm/tariffs'){permit(user,['admin','manager','reception','doctor','cashier']);const doctorId=Number(url.searchParams.get('doctor_id')||user.id);if(user.role==='doctor'&&doctorId!==user.id)fail('forbidden',403);let locked_service=null;if(url.searchParams.get('appointment_id')){const a=clinic.get('SELECT * FROM appointments WHERE id=? AND doctor_id=?',Number(url.searchParams.get('appointment_id')),doctorId);if(!a)fail('not_found',404);const ch=clinic.get('SELECT * FROM charges WHERE source_key=? AND NOT EXISTS(SELECT 1 FROM charge_voids v WHERE v.charge_id=charges.id)',`appointment:${a.id}`);if(ch)locked_service={service_id:a.service_id,unit_price:ch.amount};}const services=clinic.doctorCatalog(doctorId);if(locked_service&&!services.some(s=>s.id===locked_service.service_id)){const s=clinic.get('SELECT * FROM services WHERE id=?',locked_service.service_id);services.push({...s,base_price:s.price,enabled:true});}return send(200,{doctor_id:doctorId,services,locked_service});}
        if(path==='/api/crm/report')return send(200,clinic.crmReport(Object.fromEntries(url.searchParams),user));
        if(path==='/api/crm/notifications'){permit(user,['admin']);return send(200,{notifications:clinic.crmState(user).notifications});}
        if(path==='/api/crm/export'){const type=url.searchParams.get('type')||'report',buffer=await exportCrmXlsx(clinic,type,Object.fromEntries(url.searchParams),user,locale);res.writeHead(200,{'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Content-Disposition':`attachment; filename="dihome-${type}-${clinic.today()}.xlsx"`});res.end(buffer);return;}
        if(path==='/api/help')return send(200,help.manual(user,locale));
        if (path === '/api/session') return send(200, { user: safeUser(user), csrf: session.csrf });
        if (path === '/api/state') return send(200, buildState(user));
        const patientMatch = /^\/api\/patients\/(\d+)$/.exec(path);
        if (patientMatch) {
          const detail = clinic.patientDetail(Number(patientMatch[1]), user);
          detail.pending_ward = (detail.admissions || []).filter(a => a.status === 'active').map(a => ({ admission_id: a.id, ...clinic.stayEstimate(a.id) }));
          clinic.audit(user, 'patient.read', Number(patientMatch[1])); return send(200, detail);
        }
        if (path === '/api/reports') { permit(user, cashRoles); return send(200, clinic.report(url.searchParams.get('from') || clinic.today(), url.searchParams.get('to') || clinic.today())); }
        if(path==='/api/audit'){permit(user,['admin','manager']);const before=Number(url.searchParams.get('before')||Number.MAX_SAFE_INTEGER);if(!Number.isSafeInteger(before)||before<1)fail('invalid_range');return send(200,{rows:clinic.all('SELECT * FROM audit WHERE id<? ORDER BY id DESC LIMIT 100',before)});}
        if (path === '/api/export') {
          permit(user, ['admin', 'manager']);
          const table = { patients: 'patients', payments: 'payments', expenses: 'expenses', charges: 'charges', stock: 'stock_items',audit:'audit' }[url.searchParams.get('type')];
          if (!table) fail('invalid_export');if(table==='audit')permit(user,['admin']);
          clinic.audit(user, 'export.create', table);
          res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="dihome-${table}-${clinic.today()}.csv"` }); res.end(csv(clinic.all(`SELECT * FROM ${table}`))); return;
        }
        if (path === '/api/backup/download') {
          permit(user, ['admin']); const name = url.searchParams.get('name') || '';
          if (!/^clinic-[\dTZ-]+\.sqlite$/.test(name)) fail('not_found', 404);
          const target = join(backupDir, name); if (!existsSync(target)) fail('not_found', 404);
          const info = await stat(target); clinic.audit(user, 'backup.download', 'database');
          res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="${name}"`, 'Content-Length': info.size }); res.end(await readFile(target)); return;
        }
        fail('not_found', 404);
      }
      const data = await body(req);
      if(path==='/api/cash-ai/config')return send(200,cashAI.configure(data,user));
      if(path==='/api/cash-ai/secrets')return send(200,cashVision.saveSecrets(data,user));
      if(path==='/api/cash-ai/probe')return send(200,await cashVision.probe(user));
      if(path==='/api/cash-ai/review')return send(200,cashAI.review(data,user));
      if(path==='/api/camera/config')return send(200,camera.configure(data,user));
      if(path==='/api/camera/token')return send(200,camera.rotateToken(user));
      if(path==='/api/camera/review')return send(200,camera.review(data,user));
      if(path==='/api/camera/demo')return send(201,camera.demo(user));
      if(path==='/api/help/chat')return send(200,await help.answer(data,user));
      if (path === '/api/logout') { clinic.run('DELETE FROM sessions WHERE token=?', token); res.setHeader('Set-Cookie', sessionCookie('')); return send(200, { ok: true }); }
      const actions = {
        '/api/telegram/link-code':()=>telegram.createLinkCode(user,data.user_id||user.id),
        '/api/telegram/unlink':()=>telegram.unlink(user),
        '/api/crm/visits':()=>clinic.createCrmVisit(data,user),
        '/api/crm/visits/void':()=>clinic.voidCrmVisit(data,user),
        '/api/crm/tariffs':()=>clinic.saveDoctorTariffs(data,user),
        '/api/crm/followups':()=>clinic.updateFollowup(data,user),
        '/api/crm/notifications/read':()=>{permit(user,['admin']);clinic.run('UPDATE crm_notifications SET read_at=? WHERE read_at IS NULL',clinic.stamp());return {ok:true};},
        '/api/patients': () => clinic.createPatient(data, user),
        '/api/patients/update': () => clinic.updatePatient(data, user),
        '/api/appointments': () => clinic.createAppointment(data, user),
        '/api/appointments/status': () => clinic.appointmentStatus(data.id, data.status, user,data.reason),
        '/api/appointments/reschedule': () => clinic.rescheduleAppointment(data,user),
        '/api/notes': () => clinic.saveNote(data, user),
        '/api/beds': () => clinic.createBed(data, user),
        '/api/beds/update': () => clinic.updateBed(data, user),
        '/api/reservations': () => clinic.reserveBed(data, user),
        '/api/reservations/cancel': () => clinic.cancelReservation(data.id, user),
        '/api/admissions': () => clinic.admit(data, user),
        '/api/admissions/transfer': () => clinic.transfer(data, user),
        '/api/admissions/discharge': () => clinic.discharge(data, user),
        '/api/charges': () => clinic.addCharge(data, user),
        '/api/charges/void': () => clinic.voidCharge(data,user),
        '/api/approvals': () => clinic.requestApproval(data,user),
        '/api/approvals/review': () => clinic.reviewApproval(data,user),
        '/api/approvals/execute': () => clinic.executeApproval(data.id,user),
        '/api/payments': () => clinic.payment(data, user),
        '/api/orders': () => clinic.createOrder(data,user),
        '/api/orders/status': () => clinic.orderStatus(data,user),
        '/api/results': () => clinic.saveResult(data,user),
        '/api/prescriptions': () => clinic.prescribe(data,user),
        '/api/vitals': () => clinic.recordVitals(data,user),
        '/api/shifts/open': () => clinic.openShift(data,user),
        '/api/shifts/close': () => clinic.closeShift(data,user),
        '/api/stock/items': () => clinic.createStockItem(data, user),
        '/api/stock/receive': () => clinic.receiveStock(data, user),
        '/api/stock/issue': () => clinic.issueStock(data, user),
        '/api/recipes': () => clinic.createRecipe(data, user),
        '/api/kitchen/cook': () => clinic.cook(data, user),
        '/api/expenses': () => clinic.addExpense(data, user)
      };
      if (actions[path]) return send(201, actions[path]());
      if (path === '/api/settings') {
        permit(user, ['admin']);
        for (const key of ['clinic_name', 'phone', 'address']) {
          const value = String(data[key] || '').trim(); if (!value || value.length > 250) fail('invalid_settings');
        }
        const before=Object.fromEntries(clinic.all("SELECT key,value FROM settings WHERE key IN ('clinic_name','phone','address')").map(r=>[r.key,r.value]));
        clinic.tx(() => { for (const key of ['clinic_name', 'phone', 'address']) clinic.run('UPDATE settings SET value=? WHERE key=?', data[key].trim(), key); clinic.audit(user, 'settings.save', 'clinic',{before,after:{clinic_name:data.clinic_name.trim(),phone:data.phone.trim(),address:data.address.trim()}}); });
        return send(200, { ok: true });
      }
      if (path === '/api/services') {
        permit(user, ['admin']);
        if (typeof data.name !== 'string' || !data.name.trim() || data.name.length > 150 || !Number.isSafeInteger(Number(data.price)) || Number(data.price) < 0 || Number(data.price) > 1e12) fail('invalid_service');
        const prior=data.id?clinic.get('SELECT * FROM services WHERE id=?',Number(data.id)):null;
        if(data.id&&!prior)fail('not_found',404);
        if(prior?.active===0 && prior.source_status==='unconfirmed' && Number(data.price)<=0)fail('price_confirmation_required');
        const kind=data.kind||prior?.kind||'procedure',department=data.department_code??prior?.department_code??'';
        if(!['procedure','consultation','laboratory','diagnostic'].includes(kind)||(department&&!clinic.get('SELECT code FROM departments WHERE code=?',department)))fail('invalid_service');
        let id;
        if (data.id) { clinic.run("UPDATE services SET name=?,price=?,kind=?,department_code=?,source_status='manual',active=? WHERE id=?", data.name.trim(), Number(data.price),kind,department,prior.active===0&&prior.source_status==='unconfirmed'?1:prior.active, Number(data.id)); id = Number(data.id); }
        else id = clinic.run("INSERT INTO services(name,price,kind,department_code,source_status) VALUES(?,?,?,?,'manual')", data.name.trim(), Number(data.price),kind,department);
        clinic.audit(user, 'service.save', id,{before:prior,after:clinic.get('SELECT * FROM services WHERE id=?',id)}); return send(201, { id });
      }
      if (path === '/api/users') {
        permit(user, ['admin']);
        if (typeof data.username !== 'string' || !/^[a-z0-9_.-]{3,40}$/.test(data.username) || !roles.includes(data.role) || typeof data.name !== 'string' || !data.name.trim() || data.name.length > 150) fail('invalid_user');
        if (clinic.get('SELECT id FROM users WHERE username=?', data.username)) fail('username_exists', 409);
        const encoded = await hashPassword(data.password);
        const department=String(data.department_code||'');if(department&&!clinic.get('SELECT code FROM departments WHERE code=?',department))fail('invalid_user');
        const id = clinic.run('INSERT INTO users(username,name,role,specialty,password_hash,department_code) VALUES(?,?,?,?,?,?)', data.username, data.name.trim(), data.role, String(data.specialty || '').slice(0, 100), encoded,department);
        clinic.audit(user, 'user.create', id); return send(201, { id });
      }
      if(path==='/api/users/profile'){
        permit(user,['admin']);const target=clinic.get('SELECT * FROM users WHERE id=?',Number(data.id));if(!target)fail('not_found',404);
        const name=String(data.name||'').trim(),department=String(data.department_code||''),start=String(data.work_start||''),end=String(data.work_end||''),days=String(data.work_days||'');
        const clock=/^(?:[01]\d|2[0-3]):[0-5]\d$/;
        if(!name||name.length>150||!clock.test(start)||!clock.test(end)||start>=end||!days||days.split(',').some(d=>!/^[0-6]$/.test(d))||(department&&!clinic.get('SELECT code FROM departments WHERE code=?',department)))fail('invalid_user');
        clinic.run("UPDATE users SET name=?,specialty=?,department_code=?,work_start=?,work_end=?,work_days=?,source_status='manual' WHERE id=?",name,String(data.specialty||'').slice(0,100),department,start,end,[...new Set(days.split(','))].sort().join(','),target.id);
        clinic.audit(user,'user.profile',target.id,{before:{name:target.name,department_code:target.department_code,work_start:target.work_start,work_end:target.work_end,work_days:target.work_days},after:{name,department_code:department,work_start:start,work_end:end,work_days:days}});return send(200,{ok:true});
      }
      if(path==='/api/users/status'){
        permit(user,['admin']);const target=clinic.get('SELECT * FROM users WHERE id=?',Number(data.id));if(!target)fail('not_found',404);
        if(target.id===user.id)fail('cannot_disable_self');
        if(typeof data.active!=='boolean')fail('invalid_user');
        clinic.run('UPDATE users SET active=? WHERE id=?',data.active?1:0,target.id);
        if(!data.active)clinic.run('DELETE FROM sessions WHERE user_id=?',target.id);
        clinic.audit(user,'user.status',target.id,{before:target.active,after:data.active?1:0});return send(200,{ok:true});
      }
      if(path==='/api/users/reset-password') {
        permit(user,['admin']);const target=clinic.get('SELECT id,username,name FROM users WHERE id=?',Number(data.id));if(!target)fail('not_found',404);
        if(target.id===user.id)fail('cannot_reset_self');const password=randomBytes(15).toString('base64url');const encoded=await hashPassword(password);
        clinic.tx(()=>{clinic.run('UPDATE users SET password_hash=?,must_change_password=1 WHERE id=?',encoded,target.id);clinic.run('DELETE FROM sessions WHERE user_id=?',target.id);clinic.run('DELETE FROM telegram_login_tokens WHERE user_id=?',target.id);clinic.run('DELETE FROM telegram_link_codes WHERE user_id=?',target.id);clinic.audit(user,'user.password_reset',target.id,{username:target.username,reason:String(data.reason||'Owner reset').slice(0,1000)});});
        return send(200,{...target,password,must_change_password:true});
      }
      if(path==='/api/users/personalize') {
        permit(user,['admin']);if(clinic.get("SELECT value FROM settings WHERE key='accounts_personalized'")?.value==='1')fail('accounts_already_personalized',409);
        const users=clinic.all("SELECT id,username,name,role FROM users WHERE active=1 AND id!=? AND username!='admin'",user.id),credentials=[];
        for(const target of users){const password=randomBytes(15).toString('base64url');credentials.push({...target,password,encoded:await hashPassword(password)});}
        const oldAdminHash=data.disable_demo?await hashPassword(randomBytes(24).toString('base64url')):null;
        clinic.tx(()=>{
          for(const credential of credentials){clinic.run('UPDATE users SET password_hash=?,must_change_password=1 WHERE id=?',credential.encoded,credential.id);clinic.run('DELETE FROM sessions WHERE user_id=?',credential.id);clinic.run('DELETE FROM telegram_login_tokens WHERE user_id=?',credential.id);clinic.run('DELETE FROM telegram_link_codes WHERE user_id=?',credential.id);clinic.audit(user,'user.password_reset',credential.id,{username:credential.username,reason:'Individual account setup'});}
          if(data.disable_demo){if(user.username==='admin')fail('owner_account_required');const oldAdmin=clinic.get("SELECT id FROM users WHERE username='admin'");if(oldAdmin){clinic.run('UPDATE users SET active=0,password_hash=?,must_change_password=1 WHERE id=?',oldAdminHash,oldAdmin.id);clinic.run('DELETE FROM sessions WHERE user_id=?',oldAdmin.id);clinic.audit(user,'user.status',oldAdmin.id,{before:1,after:0,reason:'Shared demo account disabled'});}}
          clinic.run("INSERT INTO settings(key,value) VALUES('accounts_personalized','1') ON CONFLICT(key) DO UPDATE SET value='1'");
        });
        return send(200,{credentials:credentials.map(({encoded,...credential})=>credential)});
      }
      if (path === '/api/password') {
        const current = clinic.get('SELECT password_hash FROM users WHERE id=?', user.id);
        if (!await checkPassword(data.current_password, current.password_hash)) fail('invalid_credentials', 401);
        if(user.must_change_password&&(String(data.password||'').length<12||data.password===data.current_password))fail('new_password_required');
        const encoded = await hashPassword(data.password);
        clinic.run('UPDATE users SET password_hash=?,must_change_password=0 WHERE id=?', encoded, user.id);
        clinic.run('DELETE FROM sessions WHERE user_id=? AND token!=?', user.id, token);
        clinic.run('DELETE FROM telegram_login_tokens WHERE user_id=?',user.id);clinic.run('DELETE FROM telegram_link_codes WHERE user_id=?',user.id);
        clinic.audit(user, 'user.password', user.id); return send(200, { ok: true });
      }
      if (path === '/api/backup') {
        permit(user, ['admin']);
        const name = 'clinic-' + new Date().toISOString().replace(/[:.]/g, '-') + '.sqlite';
        clinic.backup(join(backupDir, name), user); return send(201, { name });
      }
      fail('not_found', 404);
    } catch (error) {
      if (res.headersSent) { res.end(); return; }
      if (error instanceof ClinicError) return send(error.status, { error: error.code });
      if (error.code?.startsWith('ERR_SQLITE') && /UNIQUE constraint/.test(error.message)) return send(409, { error: 'record_exists' });
      console.error('Request failed:', req.method, req.url?.split('?')[0], error.message);
      send(500, { error: 'server_error' });
    }
  });
  server.requestTimeout = 30000;
  const cameraTimer=setInterval(()=>{try{camera.process();cashAI.process();}catch(error){console.error('Camera review processing failed:',error.message);}},30000);
  const cashTimer=setInterval(()=>{void cashVision.tick().catch(()=>{cashAI.health={...cashAI.health,state:'error',error:'worker_failed'};});},2000);cashTimer.unref();
  cameraTimer.unref();
  server.on('listening',()=>agentPoller.start());
  server.on('close',()=>{clearInterval(cameraTimer);clearInterval(cashTimer);cashVision.stop();agentPoller.stop();telegram.stop();});
  return { server, clinic,telegram,help,camera,cashAI,cashVision };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mode = process.env.CLINIC_MODE || 'production';
  if (!['demo','production'].includes(mode)) throw new Error('CLINIC_MODE must be demo or production.');
  const production = mode === 'production';
  const app = await createApp({production});
  const port = Number(process.env.PORT || 5081), host = process.env.HOST || '127.0.0.1';
  app.telegram.start();
  app.server.listen(port, host, () => console.log(`DiHome Medical Hospital: http://localhost:${port}\nDatabase: ${defaultDatabaseFile(production)}\n${app.clinic.get("SELECT value FROM settings WHERE key='accounts_personalized'")?.value==='1'?'Individual accounts enabled. Sign in with your own credentials.':'Demo login: admin / Demo2026!'}`));
  const stop = () => {app.telegram.stop();app.server.close(() => { app.clinic.close(); process.exit(0); });};
  process.on('SIGTERM', stop); process.on('SIGINT', stop);
}
