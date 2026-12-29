import {permit,fail} from './errors.mjs';
export const cashTypes=['cash_received','cash_handed_over','cash_to_drawer','cash_from_drawer','cash_to_pocket','cash_to_bag','unclear_cash_movement','card_handed_over','normal_activity','uncertain'];
export const cashLabels={cash_received:'Pul qabul qilish ko‘rindi',cash_handed_over:'Pul uzatish ko‘rindi',cash_to_drawer:'Pul kassa tortmasiga qo‘yilishi ko‘rindi',cash_from_drawer:'Pul tortmadan olinishi ko‘rindi',cash_to_pocket:'Pul cho‘ntakka qo‘yilganga o‘xshaydi',cash_to_bag:'Pul sumkaga qo‘yilganga o‘xshaydi',unclear_cash_movement:'Pul harakatining manzili noaniq',card_handed_over:'Karta uzatilganga o‘xshaydi — to‘lov tasdiqlanmagan',normal_activity:'Oddiy holat',uncertain:'Tasvir bo‘yicha xulosa noaniq'};
const fields=['event_type','cash_visible','destination_visible','sequence_complete','confidence','description','requires_review'];
export function validateAnalysis(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!fields.includes(k))||fields.some(k=>!(k in value)))fail('cash_ai_invalid_result');
 if(!cashTypes.includes(value.event_type)||['cash_visible','destination_visible','sequence_complete','requires_review'].some(k=>typeof value[k]!=='boolean')||typeof value.confidence!=='number'||!Number.isFinite(value.confidence)||value.confidence<0||value.confidence>1||typeof value.description!=='string'||!value.description.trim()||value.description.length>1500)fail('cash_ai_invalid_result');
 const result={...value};
 if(value.event_type.startsWith('cash_')&&(!value.cash_visible||!value.sequence_complete||!value.destination_visible))result.event_type='uncertain';
 if(value.event_type==='card_handed_over'&&(!value.sequence_complete||!value.destination_visible))result.event_type='uncertain';
 if(result.event_type==='uncertain')result.description='Tasvirda predmet yoki harakatning to‘liq ketma-ketligi yetarlicha aniq emas. Inson tekshiruvi kerak.';
 return result;
}
export const defaultCashConfig={enabled:false,provider:'ollama',endpoint:'http://127.0.0.1:11434',model:'qwen2.5vl:7b',external_consent:false,interval_seconds:30,confidence:0.8,window_minutes:5,telegram:false,cameras:{}};
export class CashMonitor{
 constructor(clinic,camera){this.c=clinic;this.camera=camera;this.health={state:'not_checked',error:'',last_success:null};
 clinic.db.exec(`CREATE TABLE IF NOT EXISTS cash_ai_config(id INTEGER PRIMARY KEY CHECK(id=1),json TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS cash_ai_events(id INTEGER PRIMARY KEY,event_id TEXT NOT NULL UNIQUE,camera_id TEXT NOT NULL,occurred_at TEXT NOT NULL,due_at TEXT NOT NULL,analysis TEXT NOT NULL,priority TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'unreviewed',processed INTEGER NOT NULL DEFAULT 0,note TEXT NOT NULL DEFAULT '',reviewed_by INTEGER REFERENCES users(id),reviewed_at TEXT,created_at TEXT NOT NULL);
 CREATE INDEX IF NOT EXISTS cash_ai_due ON cash_ai_events(processed,due_at);
 CREATE TABLE IF NOT EXISTS cash_ai_jobs(id INTEGER PRIMARY KEY,source_id INTEGER UNIQUE NOT NULL REFERENCES camera_events(id),camera_id TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',created_at TEXT NOT NULL,error TEXT NOT NULL DEFAULT '');`);
 clinic.run('INSERT OR IGNORE INTO cash_ai_config VALUES(1,?)',JSON.stringify(defaultCashConfig));
 clinic.run("UPDATE cash_ai_jobs SET status='interrupted',error='server_restarted' WHERE status='running'");
 }
 config(){return JSON.parse(this.c.get('SELECT json FROM cash_ai_config WHERE id=1').json);}
 configure(data,actor){permit(actor,['admin']);const next={...this.config(),...data};
 if(!['ollama','openai','gemini','compatible'].includes(next.provider)||typeof next.enabled!=='boolean'||typeof next.external_consent!=='boolean'||typeof next.telegram!=='boolean')fail('cash_ai_invalid_config');
 if(!/^[a-zA-Z0-9_.:/-]{1,100}$/.test(next.model)||!Number.isInteger(next.interval_seconds)||next.interval_seconds<15||next.interval_seconds>600||!Number.isInteger(next.window_minutes)||next.window_minutes<1||next.window_minutes>30||!Number.isFinite(next.confidence)||next.confidence<0.5||next.confidence>0.99)fail('cash_ai_invalid_config');
 if(next.provider==='ollama'&&/cloud/i.test(next.model))fail('cash_ai_local_only');
 if(next.provider==='ollama'||next.provider==='compatible'){let u;try{u=new URL(next.endpoint);}catch{fail('cash_ai_invalid_config');}if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||u.username||u.password||u.pathname!=='/'||u.search||u.hash)fail('cash_ai_local_only');}
 if(['openai','gemini'].includes(next.provider)&&!next.external_consent)fail('cash_ai_consent_required');
 if(!next.cameras||typeof next.cameras!=='object'||Array.isArray(next.cameras))fail('cash_ai_invalid_config');
 const allowed=[this.camera.rawConfig().camera_id,this.camera.rawConfig().cash_camera_id].filter(Boolean);
 for(const [id,roi] of Object.entries(next.cameras)){
  if(!allowed.includes(id)||!roi||Object.keys(roi).sort().join(',')!=='h,w,x,y'||Object.values(roi).some(n=>typeof n!=='number'||!Number.isFinite(n)||n<0||n>1)||roi.w<0.05||roi.h<0.05||roi.x+roi.w>1.000001||roi.y+roi.h>1.000001)fail('cash_ai_invalid_region');
 }
 if(next.enabled&&!Object.keys(next.cameras).length)fail('cash_ai_region_required');
 const safe=Object.fromEntries(Object.keys(defaultCashConfig).map(k=>[k,next[k]]));
 this.c.run('UPDATE cash_ai_config SET json=? WHERE id=1',JSON.stringify(safe));this.c.audit(actor,'cash_ai.configure','settings');return {ok:true};
 }
 enqueue(source){const cfg=this.config();if(!cfg.enabled||source.is_demo||source.type!=='person'||!cfg.cameras[source.camera_id]||+this.c.now()-Date.parse(source.occurred_at)>60000)return;
 const last=this.c.get('SELECT created_at FROM cash_ai_jobs WHERE camera_id=? ORDER BY id DESC LIMIT 1',source.camera_id);
 if(last&&+this.c.now()-Date.parse(last.created_at)<cfg.interval_seconds*1000)return;
 // Bounded queue: late live snapshots would misrepresent the original event.
 if(this.c.get("SELECT COUNT(*) n FROM cash_ai_jobs WHERE status IN('pending','running')").n>=4)return;
 this.c.run('INSERT OR IGNORE INTO cash_ai_jobs(source_id,camera_id,created_at) VALUES(?,?,?)',source.id,source.camera_id,this.c.stamp());
 }
 record({event_id,camera_id,occurred_at,analysis}){
 if(typeof event_id!=='string'||!event_id||event_id.length>120||![this.camera.rawConfig().camera_id,this.camera.rawConfig().cash_camera_id].filter(Boolean).includes(camera_id))fail('cash_ai_invalid_event');
 const at=Date.parse(occurred_at);if(!Number.isFinite(at)||at>+this.c.now()+120000||at<+this.c.now()-86400000*7)fail('camera_invalid_time');
 const result=validateAnalysis(analysis),prior=this.c.get('SELECT * FROM cash_ai_events WHERE event_id=?',event_id);
 if(prior){if(prior.camera_id!==camera_id||prior.analysis!==JSON.stringify(result)||prior.occurred_at!==new Date(at).toISOString())fail('camera_event_conflict',409);return {id:prior.id,duplicate:true};}
 const cfg=this.config(),strong=result.cash_visible&&result.destination_visible&&result.sequence_complete&&result.confidence>=cfg.confidence;
 const priority=strong&&['cash_to_pocket','cash_to_bag'].includes(result.event_type)?'high':'low';
 const recent=this.c.get('SELECT * FROM cash_ai_events WHERE camera_id=? AND occurred_at>=? ORDER BY id DESC LIMIT 1',camera_id,new Date(at-60000).toISOString());
 if(recent&&JSON.parse(recent.analysis).event_type===result.event_type){this.c.audit({id:1,name:'AI',role:'admin'},'cash_ai.duplicate',recent.id);return {id:recent.id,duplicate:true};}
 const id=Number(this.c.run('INSERT INTO cash_ai_events(event_id,camera_id,occurred_at,due_at,analysis,priority,created_at) VALUES(?,?,?,?,?,?,?)',event_id,camera_id,new Date(at).toISOString(),new Date(at+cfg.window_minutes*60000).toISOString(),JSON.stringify(result),priority,this.c.stamp()));
 return {id,duplicate:false};
 }
 correlation(event){const from=new Date(Date.parse(event.occurred_at)-120000).toISOString(),to=event.due_at;
 const payments=this.c.all('SELECT id,amount,kind,method,created_at,shift_id FROM payments WHERE created_at>=? AND created_at<=? ORDER BY created_at LIMIT 100',from,to);
 const expenses=this.c.all('SELECT id,amount,method,created_at,shift_id FROM expenses WHERE created_at>=? AND created_at<=? LIMIT 100',from,to);
 const registrations=this.c.get(`SELECT (SELECT COUNT(*) FROM patients WHERE created_at>=? AND created_at<=?)+(SELECT COUNT(*) FROM appointments WHERE created_at>=? AND created_at<=? AND status!='cancelled') n`,from,to,from,to).n;
 const shifts=this.c.all('SELECT id,actor_id,opened_at,closed_at FROM cash_shifts WHERE opened_at<=? AND (closed_at IS NULL OR closed_at>=?) LIMIT 30',to,from);
 const audit=this.c.all('SELECT id,action,entity_id,created_at FROM audit WHERE created_at>=? AND created_at<=? AND (action LIKE \'payment.%\' OR action LIKE \'cash.%\' OR action LIKE \'expense.%\') LIMIT 100',from,to);
 const type=JSON.parse(event.analysis).event_type,card=type==='card_handed_over';
 const nearby=card?payments.some(p=>p.method==='card'&&p.kind!=='refund'):type==='cash_from_drawer'?payments.some(p=>p.method==='cash'&&p.kind==='refund')||expenses.some(p=>p.method==='cash'):payments.some(p=>p.method==='cash'&&p.kind!=='refund');
 const waiting=+this.c.now()<Date.parse(to);
 return {code:['normal_activity','uncertain'].includes(type)?'not_applicable':waiting?'waiting':nearby?'nearby_record':card?'no_card_record':'no_cash_record',payments,expenses,registrations,shifts,audit,identity_verified:false,payment_verified:false,window_from:from,window_to:to};
 }
 process(){for(const e of this.c.all('SELECT * FROM cash_ai_events WHERE processed=0 AND due_at<=? LIMIT 100',this.c.stamp())){
 const result=JSON.parse(e.analysis),corr=this.correlation(e),action=(result.cash_visible||result.event_type==='card_handed_over')&&result.sequence_complete&&result.confidence>=this.config().confidence&&!['normal_activity','uncertain'].includes(result.event_type),missing=['no_cash_record','no_card_record'].includes(corr.code);
 const priority=e.priority==='high'?'high':action&&missing?'medium':'low';
 this.c.tx(()=>{this.c.run('UPDATE cash_ai_events SET processed=1,priority=? WHERE id=?',priority,e.id);
 if(priority!=='low')this.c.run('INSERT INTO crm_notifications(kind,title,details,created_at) VALUES(?,?,?,?)','cash_ai_review',cashLabels[result.event_type]+' — tekshirish kerak',JSON.stringify({cash_ai_id:e.id,camera_id:e.camera_id,occurred_at:e.occurred_at,priority,telegram_enabled:this.config().telegram,correlation:corr.code}),this.c.stamp());});
 }}
 state(actor){permit(actor,['admin']);this.process();const events=this.c.all('SELECT * FROM cash_ai_events ORDER BY occurred_at DESC,id DESC LIMIT 200').map(e=>({...e,analysis:JSON.parse(e.analysis),label:cashLabels[JSON.parse(e.analysis).event_type],correlation:this.correlation(e)}));
 return {config:this.config(),health:this.health,events,counts:{today:this.c.get('SELECT COUNT(*) n FROM cash_ai_events WHERE date(datetime(occurred_at,\'+5 hours\'))=?',this.c.today()).n,unreviewed:events.filter(e=>e.status==='unreviewed').length,high:events.filter(e=>e.priority==='high'&&e.status==='unreviewed').length,unmatched:events.filter(e=>['no_cash_record','no_card_record'].includes(e.correlation.code)).length},jobs:this.c.all('SELECT id,camera_id,status,created_at,error FROM cash_ai_jobs ORDER BY id DESC LIMIT 10')};
 }
 review(data,actor){permit(actor,['admin']);if(!Number.isSafeInteger(Number(data.id))||!['reviewed','normal','false_positive','more_review'].includes(data.status)||typeof data.note!=='string'||!data.note.trim()||data.note.length>1000)fail('cash_ai_invalid_review');if(!this.c.get('SELECT id FROM cash_ai_events WHERE id=?',Number(data.id)))fail('not_found',404);
 this.c.tx(()=>{this.c.run('UPDATE cash_ai_events SET status=?,note=?,reviewed_by=?,reviewed_at=? WHERE id=?',data.status,data.note.trim(),actor.id,this.c.stamp(),Number(data.id));this.c.audit(actor,'cash_ai.review',data.id,{status:data.status,note:data.note.trim()});});return {ok:true};}
}
