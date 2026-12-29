export class AgentPoller {
 constructor(monitor,{enabled=process.env.CLINIC_AGENT_POLL==='1',fetcher=fetch}={}){this.monitor=monitor;this.enabled=enabled;this.fetcher=fetcher;this.busy=false;}
 async tick(){
  if(!this.enabled||this.busy)return;this.busy=true;
  try{
   const cfg=this.monitor.rawConfig(),base=new URL(cfg.agent_url);
   if(!['127.0.0.1','localhost','[::1]'].includes(base.hostname))throw Error('Polling requires loopback Agent URL');
   const headers={};if(process.env.CLINIC_AGENT_USER)headers.authorization='Basic '+Buffer.from(process.env.CLINIC_AGENT_USER+':'+(process.env.CLINIC_AGENT_PASSWORD||'')).toString('base64');
   const response=await this.fetcher(new URL('/q/getalerts?limit=100',base).href,{headers,signal:AbortSignal.timeout(5000),redirect:'error'});
   if(!response.ok)throw Error('Agent API unavailable');const data=await response.json();if(!Array.isArray(data.alerts))throw Error('Agent alert format unsupported');
   for(const alert of data.alerts){
    const tags=Array.isArray(alert.tags)?alert.tags:String(alert.tags||'').split(/[,;\s]+/);
    if(Number(alert.ot)!==2||![cfg.camera_id,cfg.cash_camera_id].filter(Boolean).includes(String(alert.oid))||!tags.some(t=>['person','человек','odam','одам'].includes(String(t).trim().toLowerCase()))||!/^\d+$/.test(String(alert.id)))continue;
    if(!Number.isFinite(Date.parse(alert.utc)))continue;
    if(Date.parse(alert.utc)<Date.now()-7*86400000)continue;
    this.monitor.ingest({event_id:'agent-'+alert.oid+'-'+alert.id+'-'+Date.parse(alert.utc),camera_id:String(alert.oid),type:'person',occurred_at:alert.utc});
   }
   this.lastError='';
  }catch{this.lastError='Agent API / AI alerts not ready';}finally{this.busy=false;}
 }
 start(){if(!this.enabled||this.timer)return;void this.tick();this.timer=setInterval(()=>void this.tick(),5000);this.timer.unref();}
 stop(){clearInterval(this.timer);this.timer=null;}
}
