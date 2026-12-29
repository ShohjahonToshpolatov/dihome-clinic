import {createCashUI} from './cash-ui.mjs';
const statuses={pending:'Kutilmoqda',needs_review:'Tekshirish kerak',confirmed:'Tekshirildi',dismissed:'Izohlandi',system:'Tizim hodisasi'};
const moment=value=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Tashkent',dateStyle:'short',timeStyle:'medium'}).format(new Date(value));
export const registrationMessage=event=>event.assessment?.message||'Hodisa yozuvlari tekshirilmoqda.';
export function cameraDashboardMarkup(summary,esc){
  if(!summary)return '';
  return `<section class="panel"><div class="panel-heading"><h2>Reception nazorati</h2><a href="#camera" class="count-badge">${summary.no_registration} tekshirish kerak</a></div><p class="info-note">${summary.pending} hodisa uchun yangi bemor/qabul yozuvi kutilmoqda. Odam shaxsi avtomatik tasdiqlanmaydi.</p>${summary.recent.map(e=>`<p><strong>${moment(e.occurred_at)}</strong> · ${esc(e.camera_name)} — ${esc(e.message)} <a href="#camera">Hodisa #${e.id}</a></p>`).join('')}${summary.no_registration?'':'<p class="muted small">Hozircha yozuvsiz reception hodisasi aniqlanmagan. Bu kamera ulanganini tasdiqlamaydi; ulanishni Kamera nazoratida tekshiring.</p>'}</section>`;
}
export function createCameraUI({api,esc,toast}){
  const cash=createCashUI({api,esc,toast});
  let timer, generation=0, filters='';
  const timeline=(base,event)=>{
    const url=new URL(base);url.searchParams.set('start','Timeline');
    url.searchParams.set('from',String(Date.parse(event.occurred_at)-60000));
    url.searchParams.set('to',String(Date.parse(event.due_at)+60000));return url.href;
  };
  function view(){return '<section id="camera-panel" class="panel camera-panel"><p class="info-note">Kamera nazorati yuklanmoqda…</p></section>';}
  async function mount(page){
    clearInterval(timer);const current=++generation;
    if(page!=='camera')return;
    const panel=document.querySelector('#camera-panel');if(!panel)return;
    try{
      const data=await api('camera');if(current!==generation||!panel.isConnected)return;
      const cfg=data.camera;
      panel.innerHTML=`<p class="info-note">Reception hodisalari. Vaqtlar Toshkent vaqti (UTC+5). Kamera hodisasi — odam soni yoki o‘g‘rilik isboti emas. Yaqin vaqtdagi yozuvlar faqat tekshirishga yordam beradi.</p>
      <div id="camera-summary" aria-live="polite"></div>
      <details><summary>Ulash va sozlash</summary><form id="camera-config" class="camera-form">
      <label>Agent DVR manzili<input name="agent_url" type="url" required value="${esc(cfg.agent_url)}"></label>
      <label>Kamera ID<input name="camera_id" required pattern="[0-9]+" value="${esc(cfg.camera_id)}"></label>
      <label>Kassa Agent ID (ixtiyoriy)<input name="cash_camera_id" pattern="[0-9]*" value="${esc(cfg.cash_camera_id||'')}"></label>
      <label>Kamera nomi<input name="name" required maxlength="80" value="${esc(cfg.name)}"></label>
      <label>Tekshirishgacha kutish (daqiqa)<input name="wait_minutes" type="number" min="1" max="120" required value="${cfg.wait_minutes}"></label>
      <button class="btn primary" type="submit">Saqlash</button></form>
      <div class="row-actions"><button class="btn secondary" id="camera-token">Ulash kalitini yaratish / almashtirish</button><button class="btn secondary" id="camera-demo">Kamerasiz sinov hodisasi</button></div>
      <p class="info-note">Kalit: ${cfg.token_configured?'yaratilgan':'hali yaratilmagan'}. Almashtirish eski kalitni bekor qiladi. Agent DVR havolasi owner ochadigan kompyuterdan yetib boriladigan manzil bo‘lsin.</p>
      <div id="camera-secret" hidden></div></details><section id="camera-editor" hidden></section>
      <form id="camera-filter" class="camera-form"><label>Boshlanish sanasi<input name="from" type="date"></label><label>Tugash sanasi<input name="to" type="date"></label><label>Holat<select name="status"><option value="">Barchasi</option>${Object.entries(statuses).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label><button class="btn secondary">Filtrlash</button><a class="btn secondary" id="camera-export" href="/api/camera/export">CSV yuklash</a></form>
      <p class="info-note">Oxirgi 500 hodisa ko‘rsatiladi. Eski davr uchun sana filtrini qo‘llang. Har 15 soniyada yangilanadi.</p><div id="camera-events"></div>`;
      const cashPanel=document.createElement('section');cashPanel.id='cash-ai-panel';cashPanel.className='panel';panel.prepend(cashPanel);
      await cash.mount(panel);
      filters='';render(data,panel);
      panel.querySelector('#camera-config').onsubmit=async event=>{
        event.preventDefault();try{await api('camera/config',Object.fromEntries(new FormData(event.target)));toast('Saqlandi');}catch(error){toast(error.message,true);}
      };
      async function rotate(){
        try{const d=await api('camera/token',{});cfg.token_configured=true;const target=panel.querySelector('#camera-secret');target.hidden=false;
          target.innerHTML=`<p>Faqat shu safar ko‘rsatiladi. Setup-Camera-Bridge.ps1 so‘raganda kiriting, GitHub yoki chatga yubormang.</p><input type="password" readonly aria-label="Ulash kaliti"><button class="btn secondary" type="button">Kalitni ko‘rsatish / yashirish</button>`;
          target.querySelector('input').value=d.token;target.querySelector('button').onclick=()=>{const input=target.querySelector('input');input.type=input.type==='password'?'text':'password';};
        }catch(error){toast(error.message,true);}
      }
      function editor(title,fields,save){
        const target=panel.querySelector('#camera-editor');target.hidden=false;
        target.innerHTML=`<form class="camera-form"><h3>${esc(title)}</h3>${fields}<button class="btn primary" type="submit">Tasdiqlash va saqlash</button><button class="btn secondary" type="button">Bekor qilish</button></form>`;
        target.querySelector('button[type="button"]').onclick=()=>{target.hidden=true;};
        target.querySelector('form').onsubmit=async event=>{event.preventDefault();try{await save(Object.fromEntries(new FormData(event.target)));target.hidden=true;}catch(error){toast(error.message,true);}};
        target.scrollIntoView({block:'center'});target.querySelector('textarea')?.focus();
      }
      panel.querySelector('#camera-token').onclick=()=>{
        if(cfg.token_configured)editor('Eski kalit bekor qilinadi. Bridge yangi kalit bilan qayta sozlanishi kerak.','',rotate);
        else void rotate();
      };
      panel.querySelector('#camera-demo').onclick=async()=>{try{await api('camera/demo',{});await update();toast('SINOV hodisasi yaratildi');}catch(error){toast(error.message,true);}};
      panel.querySelector('#camera-filter').onsubmit=async event=>{
        event.preventDefault();const f=Object.fromEntries(new FormData(event.target)), params=new URLSearchParams();
        if(f.from)params.set('from',f.from+'T00:00:00+05:00');if(f.to)params.set('to',f.to+'T23:59:59.999+05:00');if(f.status)params.set('status',f.status);
        filters=params.toString();panel.querySelector('#camera-export').href='/api/camera/export?'+filters;await update();
      };
      panel.querySelector('#camera-events').onclick=async event=>{
        const button=event.target.closest('[data-camera-review]');if(!button)return;
        const id=Number(button.dataset.id), status=button.dataset.cameraReview;
        editor('Hodisa #'+id+' — '+statuses[status],'<label>Tekshiruv izohi<textarea name="note" required maxlength="1000" rows="3"></textarea></label>',async({note})=>{
          await api('camera/review',{id,status,note});await update();toast('Tekshiruv saqlandi');
        });
      };
      async function update(){try{const d=await api('camera?'+filters);if(current===generation&&panel.isConnected){render(d,panel);await cash.refresh();}}catch(error){if(current===generation)toast(error.message,true);}}
      timer=setInterval(update,15000);
    }catch(error){if(panel.isConnected)panel.textContent=error.message;}
  }
  function render(data,panel){
    const c=data.camera;
    panel.querySelector('#camera-summary').innerHTML=`<div class="camera-stats"><strong>${data.counts.needs_review} tekshirish kerak</strong><span>${data.counts.pending} kutilmoqda</span><span>Oxirgi signal: ${c.last_received_at?moment(c.last_received_at):'hali yo‘q'}</span><span>${esc(c.connection==='offline'?'Uzilish bildirildi':c.connection==='connected'?'Oxirgi signal olindi (doimiy health-check emas)':'Ulanish tekshirilmagan')}</span></div>`;
      panel.querySelector('#camera-events').innerHTML=data.events.length?data.events.map(e=>`<article class="camera-event"><div class="panel-heading"><h3>${e.is_demo?'SINOV · ':''}${esc(e.camera_name)} · ${esc(e.type==='person'&&e.camera_role==='cash'?'Kassa hududidagi odam hodisasi':({person:'Reception hodisasi',offline:'Kamera uzildi',online:'Kamera qayta ulandi'})[e.type])}</h3><span class="pill ${e.status==='needs_review'?'amber':'blue'}">${statuses[e.status]}</span></div>
      <strong>${moment(e.occurred_at)}</strong><small class="cell-small">Qabul qilindi: ${moment(e.received_at)} · #${e.id}</small>
      ${e.type==='person'?`<p>${esc(registrationMessage(e))} ${e.status==='pending'?'Kutish muddati: '+moment(e.due_at):''}</p><small>Shu vaqtdan 2 daqiqa oldin boshlab kutish muddati tugaguncha kiritilgan yozuvlar solishtiriladi. To‘lovning o‘zi ro‘yxatga olish hisoblanmaydi.</small>
      ${e.candidates.length?`<details><summary>Yaqin vaqtdagi yozuvlar (${e.candidates.length}, ko‘pi bilan 20)</summary><ul>${e.candidates.map(r=>`<li>${({payment:'To‘lov',appointment:'Qabul',patient:'Yangi bemor'})[r.kind]} #${r.id} · bemor #${r.patient_id} · ${moment(r.created_at)}${r.amount?' · '+r.amount+' UZS':''}</li>`).join('')}</ul></details>`:''}`:''}
      ${e.note?`<p>Izoh: ${esc(e.note)} · ${e.reviewed_at?moment(e.reviewed_at):''}</p>`:''}
      <div class="row-actions">${!e.is_demo?`<a class="btn secondary" href="${esc(timeline(c.agent_url,e))}" target="_blank" rel="noopener noreferrer">Shu vaqt videosini ochish</a>`:''}
      <button class="btn secondary" data-camera-review="confirmed" data-id="${e.id}">Tekshirildi</button><button class="btn secondary" data-camera-review="dismissed" data-id="${e.id}">Sabab bilan izohlash</button></div>
      ${!e.is_demo?'<small>Video Agent DVR’da yozilgan va hali saqlangan bo‘lsa ochiladi. Alohida oynada kamera va yozuvni tanlang.</small>':''}</article>`).join(''):'<p class="info-note">Hozircha hodisa yo‘q. Ulash va sozlash bo‘limidan sinov yarating.</p>';
  }
  return {view,mount};
}
