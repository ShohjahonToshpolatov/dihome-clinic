import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { fail, permit } from './errors.mjs';

const digest = value => createHash('sha256').update(value).digest();
const text = (value,max=100) => typeof value==='string' && value.trim() && value.length<=max ? value.trim() : fail('camera_invalid_value');
export class CameraMonitor {
  constructor(clinic) {
    this.c=clinic;
    clinic.db.exec(`CREATE TABLE IF NOT EXISTS camera_config (
      id INTEGER PRIMARY KEY CHECK(id=1), agent_url TEXT NOT NULL DEFAULT 'http://127.0.0.1:8090',
      camera_id TEXT NOT NULL DEFAULT '1', name TEXT NOT NULL DEFAULT 'Reception',
      wait_minutes INTEGER NOT NULL DEFAULT 10, token_hash TEXT, connection TEXT NOT NULL DEFAULT 'unknown', last_received_at TEXT);
      INSERT OR IGNORE INTO camera_config(id) VALUES(1);
      CREATE TABLE IF NOT EXISTS camera_events (
      id INTEGER PRIMARY KEY, event_id TEXT UNIQUE NOT NULL, camera_id TEXT NOT NULL, camera_name TEXT NOT NULL,
      type TEXT NOT NULL, occurred_at TEXT NOT NULL, received_at TEXT NOT NULL, due_at TEXT NOT NULL,
      status TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', reviewed_by INTEGER REFERENCES users(id), reviewed_at TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0);
      CREATE INDEX IF NOT EXISTS camera_pending ON camera_events(status,due_at);
      CREATE INDEX IF NOT EXISTS camera_time ON camera_events(occurred_at);`);
    if(!clinic.all('PRAGMA table_info(camera_config)').some(c=>c.name==='cash_camera_id'))clinic.db.exec("ALTER TABLE camera_config ADD COLUMN cash_camera_id TEXT NOT NULL DEFAULT ''");
    if(!clinic.all('PRAGMA table_info(camera_config)').some(c=>c.name==='min_presence_seconds'))clinic.db.exec('ALTER TABLE camera_config ADD COLUMN min_presence_seconds INTEGER NOT NULL DEFAULT 0');
    if(!clinic.all('PRAGMA table_info(camera_events)').some(c=>c.name==='camera_role'))clinic.db.exec("ALTER TABLE camera_events ADD COLUMN camera_role TEXT NOT NULL DEFAULT 'reception'");
  }
  rawConfig(){return this.c.get('SELECT * FROM camera_config WHERE id=1');}
  configure(data,actor){
    permit(actor,['admin']);
    let url;try{url=new URL(data.agent_url);}catch{fail('camera_invalid_url');}
    if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.pathname!=='/'||url.search||url.hash)fail('camera_invalid_url');
    const id=text(data.camera_id,20), name=text(data.name,80), wait=Number(data.wait_minutes);
    if(!/^\d+$/.test(id)||!Number.isInteger(wait)||wait<1||wait>120)fail('camera_invalid_value');
    const previous=this.rawConfig();
    const presence=Number(data.min_presence_seconds??previous.min_presence_seconds);if(!Number.isInteger(presence)||presence<0||presence>300)fail('camera_invalid_value');
    this.c.run('UPDATE camera_config SET min_presence_seconds=? WHERE id=1',presence);
    const cash=data.cash_camera_id===undefined?previous.cash_camera_id:String(data.cash_camera_id).trim();
    if(cash&&(!/^[1-9][0-9]{0,8}$/.test(cash)||cash===id))fail('camera_invalid_value');
    this.c.run('UPDATE camera_config SET cash_camera_id=? WHERE id=1',cash);
    this.c.run('UPDATE camera_config SET agent_url=?,camera_id=?,name=?,wait_minutes=?,connection=?,last_received_at=? WHERE id=1',url.origin,id,name,wait,id===previous.camera_id?previous.connection:'unknown',id===previous.camera_id?previous.last_received_at:null);
    this.c.audit(actor,'camera.configure',id);
    return {ok:true};
  }
  rotateToken(actor){
    permit(actor,['admin']);const token=randomBytes(32).toString('hex');
    this.c.run('UPDATE camera_config SET token_hash=? WHERE id=1',digest(token).toString('hex'));
    this.c.audit(actor,'camera.token.rotate','integration');return {token};
  }
  authenticate(header){
    const token=/^Bearer ([a-f0-9]{64})$/.exec(header||'')?.[1], expected=this.rawConfig().token_hash;
    if(!token||!expected||!timingSafeEqual(digest(token),Buffer.from(expected,'hex')))fail('camera_auth_required',401);
  }
  ingest(data,{demo=false,actor}={}){
    if(demo)permit(actor,['admin']);
    const cfg=this.rawConfig(), eventId=text(data.event_id,120), cameraId=text(data.camera_id,20);
    if(![cfg.camera_id,cfg.cash_camera_id].filter(Boolean).includes(cameraId)||!['person','offline','online'].includes(data.type))fail('camera_invalid_value');
    const role=cameraId===cfg.cash_camera_id?'cash':'reception',cameraName=role==='cash'?'Kassa D24':cfg.name;
    const occurred=Date.parse(data.occurred_at), now=+this.c.now();
    // Offline spool may replay old events; reject implausible/future timestamps.
    if(typeof data.occurred_at!=='string'||!/(Z|[+-]\d\d:\d\d)$/.test(data.occurred_at)||!Number.isFinite(occurred)||occurred>now+120000||occurred<now-7*86400000)fail('camera_invalid_time');
    const prior=this.c.get('SELECT * FROM camera_events WHERE event_id=?',eventId);
    if(prior){
      if(prior.camera_id!==cameraId||prior.type!==data.type||prior.occurred_at!==new Date(occurred).toISOString()||prior.is_demo!==(demo?1:0))fail('camera_event_conflict',409);
      return {id:prior.id,duplicate:true};
    }
    const stamp=this.c.stamp(), due=new Date(occurred+cfg.wait_minutes*60000).toISOString();
    const id=this.c.tx(()=>{
      const result=this.c.run('INSERT INTO camera_events(event_id,camera_id,camera_name,type,occurred_at,received_at,due_at,status,is_demo,camera_role) VALUES(?,?,?,?,?,?,?,?,?,?)',eventId,cameraId,cameraName,data.type,new Date(occurred).toISOString(),stamp,due,data.type==='person'?'pending':'system',demo?1:0,role);
      const id=Number(result);
      if(!demo)this.c.run('UPDATE camera_config SET connection=?,last_received_at=? WHERE id=1',data.type==='offline'?'offline':'connected',stamp);
      if(data.type==='offline'&&!demo)this.notify(id,'camera_offline',cfg.name+' — kamera uzildi',stamp);
      return id;
    });
    this.onEvent?.(this.c.get('SELECT * FROM camera_events WHERE id=?',id));
    this.process();return {id,duplicate:false};
  }
  notify(id,kind,title,stamp){
    const event=this.c.get('SELECT occurred_at FROM camera_events WHERE id=?',id);
    const full=this.c.get('SELECT * FROM camera_events WHERE id=?',id),assessment=this.assessment(full);
    this.c.run('INSERT INTO crm_notifications(kind,title,details,created_at) VALUES(?,?,?,?)',kind,title,JSON.stringify({entity_id:id,camera_event_id:id,occurred_at:event.occurred_at,assessment:assessment?.code,window_to:full.due_at}),stamp);
  }
  process(){
    const now=this.c.stamp();
    this.c.tx(()=>{
      for(const event of this.c.all("SELECT * FROM camera_events WHERE status='pending' AND due_at<=? LIMIT 100",now)){
        this.c.run('UPDATE camera_events SET status=? WHERE id=?',this.assessment(event).code==='brief_presence'?'system':'needs_review',event.id);
        if(!event.is_demo&&this.assessment(event).code==='no_registration')this.notify(event.id,'camera_review',event.camera_name+' — yangi bemor/qabul yozuvi topilmadi; tekshirish kerak',now);
      }
    });
  }
  candidates(event){
    if(event.type!=='person')return [];
    const from=new Date(Date.parse(event.occurred_at)-120000).toISOString(), to=event.due_at;
    return this.c.all(`SELECT 'payment' kind,id,patient_id,created_at,amount FROM payments WHERE created_at>=? AND created_at<=? AND kind!='refund'
      UNION ALL SELECT 'appointment' kind,id,patient_id,created_at,NULL amount FROM appointments WHERE created_at>=? AND created_at<=? AND status!='cancelled'
      UNION ALL SELECT 'patient' kind,id,id patient_id,created_at,NULL amount FROM patients WHERE created_at>=? AND created_at<=?
      ORDER BY created_at LIMIT 20`,from,to,from,to,from,to);
  }
  assessment(event){
    if(event.type!=='person')return null;
    const from=new Date(Date.parse(event.occurred_at)-120000).toISOString(),to=event.due_at;
    const minimum=this.rawConfig().min_presence_seconds;
    if(minimum&&+this.c.now()>=Date.parse(to)){
      const samples=this.c.all("SELECT occurred_at FROM camera_events WHERE camera_id=? AND type='person' AND is_demo=? AND occurred_at>=? AND occurred_at<=? ORDER BY occurred_at",event.camera_id,event.is_demo,event.occurred_at,to);
      let start=Date.parse(event.occurred_at),last=start,long=false;
      for(const sample of samples){const at=Date.parse(sample.occurred_at);if(at-last>90000)break;last=at;if(at-start>=minimum*1000){long=true;break;}}
      if(!long)return {code:'brief_presence',message:'Davomli odam faolligi tasdiqlanmadi; ogohlantirish chiqarilmadi.',identity_verified:false,payment_verified:false};
    }
    // Payments are context, not proof that reception registered a patient.
    const registrations=this.c.get(`SELECT
      (SELECT COUNT(*) FROM patients WHERE created_at>=? AND created_at<=?)+
      (SELECT COUNT(*) FROM appointments WHERE created_at>=? AND created_at<=? AND status!='cancelled') n`,from,to,from,to).n;
    const code=+this.c.now()<Date.parse(to)?'waiting':registrations?'registration_nearby':'no_registration';
    const message={waiting:'Yangi bemor yoki qabul yozuvi kutilmoqda.',registration_nearby:'Yaqin vaqtda bemor/qabul yozuvi bor. Aynan shu odamga tegishliligi tasdiqlanmagan.',no_registration:'Belgilangan vaqt ichida yangi bemor yoki qabul yozuvi topilmadi. Tekshirish kerak.'}[code];
    return {code,message,registrations,window_from:from,window_to:to,identity_verified:false,payment_verified:false};
  }
  summary(){
    this.process();
    const active=this.c.all("SELECT * FROM camera_events WHERE is_demo=0 AND type='person' AND status IN('pending','needs_review') ORDER BY occurred_at DESC");
    const missing=active.filter(e=>e.status==='needs_review'&&this.assessment(e).code==='no_registration');
    return {no_registration:missing.length,pending:active.filter(e=>e.status==='pending').length,recent:missing.slice(0,5).map(e=>({id:e.id,camera_name:e.camera_name,occurred_at:e.occurred_at,due_at:e.due_at,message:this.assessment(e).message}))};
  }
  list(actor,{from,to,status}={}){
    permit(actor,['admin']);this.process();
    const cfg=this.rawConfig();delete cfg.token_hash;cfg.token_configured=Boolean(this.rawConfig().token_hash);
    const params=[], clauses=[];
    for(const [operator,value] of [['>=',from],['<=',to]])if(value){
      const n=Date.parse(value);if(!Number.isFinite(n))fail('camera_invalid_time');clauses.push('occurred_at'+operator+'?');params.push(new Date(n).toISOString());
    }
    if(status){if(!['pending','needs_review','confirmed','dismissed','system'].includes(status))fail('camera_invalid_value');clauses.push('status=?');params.push(status);}
    const rows=this.c.all('SELECT * FROM camera_events'+(clauses.length?' WHERE '+clauses.join(' AND '):'')+' ORDER BY occurred_at DESC,id DESC LIMIT 500',...params);
    return {camera:cfg,events:rows.map(e=>({...e,candidates:this.candidates(e),assessment:this.assessment(e)})),summary:this.summary(),limit:500,
      counts:this.c.get("SELECT COUNT(*) total,COALESCE(SUM(status='pending'),0) pending,COALESCE(SUM(status='needs_review'),0) needs_review FROM camera_events WHERE is_demo=0")};
  }
  review(data,actor){
    permit(actor,['admin']);const note=text(data.note,1000), id=Number(data.id);
    if(!Number.isSafeInteger(id)||!['confirmed','dismissed','needs_review'].includes(data.status))fail('camera_invalid_value');
    if(!this.c.get('SELECT id FROM camera_events WHERE id=?',id))fail('not_found',404);
    this.c.tx(()=>{
      this.c.run('UPDATE camera_events SET status=?,note=?,reviewed_by=?,reviewed_at=? WHERE id=?',data.status,note,actor.id,this.c.stamp(),id);
      this.c.audit(actor,'camera.review',id,{status:data.status,note});
    });return {ok:true};
  }
  demo(actor){
    permit(actor,['admin']);return this.ingest({event_id:'demo-'+randomBytes(12).toString('hex'),camera_id:this.rawConfig().camera_id,type:'person',occurred_at:this.c.stamp()},{demo:true,actor});
  }
}
