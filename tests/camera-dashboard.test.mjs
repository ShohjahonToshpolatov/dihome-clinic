import test from 'node:test';import assert from 'node:assert/strict';
import * as ui from '../public/camera-ui.mjs';
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
test('owner dashboard shows registration warnings with actual event time and safe camera labels',()=>{
 assert.equal(typeof ui.cameraDashboardMarkup,'function');
 const html=ui.cameraDashboardMarkup({no_registration:1,pending:2,recent:[{id:7,camera_name:'<script>cam</script>',occurred_at:'2026-12-29T09:40:00Z',message:'Yozuv topilmadi; tekshiring'}]},esc);
 assert.match(html,/14:40:00/);assert.match(html,/href="#camera"/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>/);assert.match(html,/2/);
});
test('registration event description distinguishes pending, missing and nearby records',()=>{
 assert.equal(typeof ui.registrationMessage,'function');
 assert.match(ui.registrationMessage({assessment:{code:'waiting',message:'Yozuv kutilmoqda'}}),/kutilmoqda/);
 assert.match(ui.registrationMessage({assessment:{code:'no_registration',message:'Yangi bemor yoki qabul yozuvi topilmadi'}}),/bemor yoki qabul/);
});
