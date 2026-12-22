export function createControls(ctx) {
  const {t,esc,button,table,field,openForm,api,refresh,toast,dialog,money,dateText,timeText}=ctx;
  const state=()=>ctx.state(),owner=()=>state()?.user.role==='admin';
  const payloadFacts=p=>Object.entries(p).map(([k,v])=>`<div><dt>${esc(t(k))}</dt><dd>${esc(v)}</dd></div>`).join('');
  function approvalPanel() {
    if(!state()?.approvals)return '';
    const list=state().approvals,pending=list.filter(r=>r.status==='pending');
    return `<section class="panel owner-controls"><div class="panel-heading"><div><span class="section-eyebrow">${esc(t('owner_control'))}</span><h2>${esc(t('approval_requests'))} <span class="count-badge">${pending.length}</span></h2></div>${!owner()?button('request_refund','request-refund','','secondary','history'):''}</div><p class="info-note">${esc(t('approval_hint'))}</p>${table(['date','employee','kind','amount','status','actions'],list.map(r=>`<tr><td>${dateText(r.created_at)}<small class="cell-small">${timeText(r.created_at)}</small></td><td>${esc(r.requested_by_name)}<small class="cell-small">${r.reviewed_by_name?esc(t('reviewed_by'))+': '+esc(r.reviewed_by_name):''}</small></td><td>${esc(t(r.type))}<details class="audit-details"><summary>${esc(t('details'))}</summary><p>${esc(r.reason)}</p><dl>${payloadFacts(r.payload)}</dl>${r.review_note?`<p>${esc(r.review_note)}</p>`:''}</details></td><td>${money(r.payload.amount)}</td><td><span class="pill ${r.status==='rejected'?'rose':r.status==='pending'?'amber':'green'}">${esc(t(r.status))}</span></td><td><div class="row-actions">${owner()&&r.status==='pending'?button('approve','approve-request',r.id,'table-btn')+button('reject','reject-request',r.id,'table-btn danger-text'):''}${!owner()&&r.status==='approved'?button('execute','execute-request',r.id,'primary'):''}</div></td></tr>`))}</section>`;
  }
  function changeDetails(raw) {
    const d=JSON.parse(raw);const show=value=>value===null||value===undefined?'—':typeof value==='object'?esc(JSON.stringify(value)):esc(value);
    if(d.before!==undefined&&d.after!==undefined){
      if(d.before&&d.after&&typeof d.before==='object'&&typeof d.after==='object')return table(['field','before','after'],[...new Set([...Object.keys(d.before),...Object.keys(d.after)])].filter(k=>JSON.stringify(d.before[k])!==JSON.stringify(d.after[k])).map(k=>`<tr><td>${esc(t(k==='department_code'?'department':k))}</td><td>${show(d.before[k])}</td><td>${show(d.after[k])}</td></tr>`));
      return table(['before','after'],[`<tr><td>${show(d.before)}</td><td>${show(d.after)}</td></tr>`]);
    }
    return `<dl>${Object.entries(d).map(([k,v])=>`<div><dt>${esc(t(k))}</dt><dd>${typeof v==='object'&&v?Object.entries(v).map(([key,value])=>`${esc(t(key))}: ${show(value)}`).join('<br>'):show(v)}</dd></div>`).join('')}</dl>`;
  }
  function auditView() {
    return `${owner()?approvalPanel():''}<section class="panel"><div class="panel-heading"><h2>${esc(t('change_history'))}</h2>${owner()?`<a class="btn secondary" href="/api/export?type=audit">${esc(t('export_csv'))}</a>`:''}</div><p class="info-note">${esc(t('audit_immutable_hint'))}</p>${table(['date','employee','action','entity','details'],state().audit.map(a=>`<tr><td>${dateText(a.created_at)}<small class="cell-small">${timeText(a.created_at)}</small></td><td>${esc(a.actor_name)}</td><td><code>${esc(t('audit.'+a.action).startsWith('audit.')?a.action:t('audit.'+a.action))}</code></td><td>#${esc(a.entity_id)}</td><td>${a.details&&a.details!=='{}'?`<details class="audit-details"><summary>${esc(t('view_changes'))}</summary><div>${changeDetails(a.details)}</div></details>`:'—'}</td></tr>`))}<div class="panel-heading"><span class="muted small">${state().audit.length} / ${state().audit_total}</span>${state().audit.length<state().audit_total?button('load_older','audit-more','','secondary'):''}</div></section>`;
  }
  function noteVersions(note) {
    if((note.versions||[]).length<2)return '';
    return `<details class="note-version-list"><summary>${esc(t('previous_notes'))} (${note.versions.length})</summary>${note.versions.map((v,i)=>`<article><strong>${esc(v.author_name)}</strong><small>${dateText(v.created_at)} ${timeText(v.created_at)} · ${esc(t('version'))} ${note.versions.length-i}</small><dl>${['complaint','diagnosis','treatment','diet'].map(k=>`<dt>${esc(t(k))}</dt><dd>${esc(k==='diet'?t(v.snapshot[k]):v.snapshot[k]||'—')}</dd>`).join('')}</dl></article>`).join('')}</details>`;
  }
  function requestRefund() {
    openForm('request_refund',field('patient_id','patient','select',{options:state().patients.filter(p=>p.account?.credit>0).map(p=>[p.id,`${p.name} · ${money(p.account.credit)}`])})+field('amount','amount','number',{min:1,step:1})+field('method','method','select',{options:['cash','card','transfer'].map(k=>[k,t(k==='transfer'?'transfer_method':k)])})+field('reason','reason','textarea'),data=>api('approvals',{type:'refund',payload:{patient_id:Number(data.patient_id),amount:Number(data.amount),method:data.method},reason:data.reason,request_id:crypto.randomUUID()}));
  }
  function review(id,decision) {
    const r=state().approvals.find(r=>r.id===Number(id));
    openForm(decision==='approved'?'approve':'reject',`<div class="full form-info"><strong>${esc(r.requested_by_name)} · ${esc(t(r.type))} · ${money(r.payload.amount)}</strong><p>${esc(r.reason)}</p></div>`+field('note','reason','textarea',{required:decision==='rejected'}),data=>api('approvals/review',{id:Number(id),decision,note:data.note}));
  }
  function credentials(result) {
    dialog.className='';dialog.innerHTML=`<div class="dialog-heading"><div><span class="section-eyebrow">DiHome</span><h2 id="dialog-title">${esc(t('temporary_login'))}</h2></div><button class="icon-btn" data-action="close-dialog" aria-label="${esc(t('close'))}">×</button></div><div class="patient-detail"><p>${esc(result.name)}</p><dl class="credential-facts"><dt>${esc(t('username'))}</dt><dd><code>${esc(result.username)}</code></dd><dt>${esc(t('temporary_password'))}</dt><dd><code>${esc(result.password)}</code></dd></dl><p class="info-note">${esc(t('credential_once_hint'))}</p></div>`;if(!dialog.open)dialog.showModal();
  }
  function resetLogin(id) {let result;openForm('reset_login',field('reason','reason','textarea'),async data=>{result=await api('users/reset-password',{id:Number(id),reason:data.reason});},{afterSave:()=>credentials(result)});}
  async function handle(action,id) {
    if(action==='audit-more'){const data=await api('audit?before='+state().audit.at(-1).id);state().audit.push(...data.rows);ctx.renderAudit();return true;}
    if(action==='request-refund'){requestRefund();return true;}
    if(action==='approve-request'||action==='reject-request'){review(id,action==='approve-request'?'approved':'rejected');return true;}
    if(action==='execute-request'){await api('approvals/execute',{id:Number(id)});await refresh();toast(t('saved'));return true;}
    if(action==='reset-login'){resetLogin(id);return true;}return false;
  }
  return {approvalPanel,auditView,noteVersions,handle};
}
