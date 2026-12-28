import test from 'node:test';
import assert from 'node:assert/strict';
test('thermal receipts offer printer setup instructions and retain selectable roll sizes',async()=>{
 const page=await import('../public/documents.mjs');const html=page.printPage('<article>DEMO</article>',{paper:'58'});
 assert.match(html,/id="printer-help"/);assert.match(html,/58 mm/);assert.match(html,/80 mm/);assert.match(html,/100%/);
});
const docs=await import('../public/documents.mjs').catch(()=>({}));
const sample={number:'DH-2026-000001',clinic:{clinic_name:'DiHome Medical Hospital',phone:'+998 50 012 23 39',address:'Toshkent'},patient:{name:'<script>patient</script>',chart_number:'DH-00001'},payment:{amount:250000,kind:'payment',method:'cash',created_at:'2026-12-22T07:00:00Z',cashier_name:'Kassir'},account:{charges:250000,paid:250000,debt:0,credit:0},charges:[{title:'Kardiolog konsultatsiyasi',amount:250000}],reconstructed:false};
test('receipt contains numbered DiHome document, line items, cashier and escaped entered data',()=>{
  assert.equal(typeof docs.receiptMarkup,'function','Printable receipt must exist');
  const html=docs.receiptMarkup(sample,'uz-Latn');assert.match(html,/DH-2026-000001/);assert.match(html,/Kardiolog konsultatsiyasi/);assert.match(html,/Kassir/);assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>patient/);
  assert.match(html,/<header class="document-header"><img src="\/logo.svg" alt="DiHome"/);
});
test('receipt supports each requested language without changing patient text',()=>{
  assert.equal(typeof docs.receiptMarkup,'function');
  for(const locale of ['en','ru','uz-Latn','uz-Cyrl','uz-New']){const html=docs.receiptMarkup(sample,locale);assert.match(html,/DiHome/);assert.match(html,/&lt;script&gt;patient/);}
});
