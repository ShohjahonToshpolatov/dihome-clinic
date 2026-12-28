import test from 'node:test';import assert from 'node:assert/strict';import {mkdtempSync,rmSync} from 'node:fs';import {join} from 'node:path';import {tmpdir} from 'node:os';import {DatabaseSync} from 'node:sqlite';import {Clinic} from '../src/clinic.mjs';
test('patient cleanup works on a backup copy, preserves catalogue and doctors, removes linked records',async()=>{
 const module=await import('../src/patient-cleanup.mjs').catch(()=>({}));assert.equal(typeof module.prepareCleanCopy,'function');
 const dir=mkdtempSync(join(tmpdir(),'dihome-clean-'));let c,clean;
 try{
  const source=join(dir,'original.sqlite');c=new Clinic({file:source,seed:true});
  c.run("INSERT INTO services(name,price,active,department_code,kind,source_status) VALUES('LOCAL UZI PRICE',987654,1,'ultrasound','diagnostic','manual')");
  c.run("UPDATE users SET name='LOCAL DOCTOR' WHERE id=3");
  const stock=c.get('SELECT id FROM stock_items LIMIT 1');
  c.run("INSERT INTO stock_moves(item_id,quantity,unit_cost,reason,patient_id,created_at,actor_id) VALUES(?,1,0,'KEEP warehouse',NULL,?,1)",stock.id,c.stamp());
  const expectedServices=c.all('SELECT * FROM services ORDER BY id'),expectedUsers=c.all('SELECT * FROM users ORDER BY id');const originalPatients=c.get('SELECT COUNT(*) n FROM patients').n;assert.ok(originalPatients>0);c.close();c=null;
  const report=await module.prepareCleanCopy(source,join(dir,'backups'));clean=new DatabaseSync(report.file);
  assert.equal(clean.prepare('SELECT COUNT(*) n FROM patients').get().n,0);assert.equal(clean.prepare('SELECT COUNT(*) n FROM payments').get().n,0);assert.equal(clean.prepare('SELECT COUNT(*) n FROM appointments').get().n,0);
  assert.deepEqual(clean.prepare('SELECT * FROM services ORDER BY id').all(),expectedServices);assert.deepEqual(clean.prepare('SELECT * FROM users ORDER BY id').all(),expectedUsers);
  assert.deepEqual(clean.prepare('PRAGMA foreign_key_check').all(),[]);assert.ok(clean.prepare("SELECT name FROM sqlite_master WHERE type='trigger' AND name='immutable_payments_delete'").get());
  assert.ok(clean.prepare("SELECT id FROM stock_moves WHERE reason='KEEP warehouse'").get());
  const original=new DatabaseSync(source,{readOnly:true});assert.equal(original.prepare('SELECT COUNT(*) n FROM patients').get().n,originalPatients);original.close();
  const backup=new DatabaseSync(report.backup,{readOnly:true});assert.equal(backup.prepare('SELECT COUNT(*) n FROM patients').get().n,originalPatients);backup.close();
 }finally{c?.close();clean?.close();rmSync(dir,{recursive:true,force:true});}
});
test('cleanup refuses a patient relation that would delete a protected staff row',async()=>{
 const {prepareCleanCopy}=await import('../src/patient-cleanup.mjs');const dir=mkdtempSync(join(tmpdir(),'dihome-refuse-'));let c;
 try{const path=join(dir,'source.sqlite');c=new Clinic({file:path,seed:true});c.db.exec('ALTER TABLE users ADD COLUMN custom_patient_id INTEGER REFERENCES patients(id)');c.run('UPDATE users SET custom_patient_id=(SELECT id FROM patients LIMIT 1) WHERE id=1');const n=c.get('SELECT COUNT(*) n FROM patients').n;c.close();c=null;
 await assert.rejects(()=>prepareCleanCopy(path,join(dir,'backups')),/configuration/);
 const db=new DatabaseSync(path,{readOnly:true});assert.equal(db.prepare('SELECT COUNT(*) n FROM patients').get().n,n);assert.ok(db.prepare('SELECT id FROM users WHERE id=1').get());db.close();
 }finally{c?.close();rmSync(dir,{recursive:true,force:true});}
});
