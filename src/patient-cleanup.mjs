import {DatabaseSync,backup} from 'node:sqlite';
import {mkdirSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
const q=name=>'"'+String(name).replaceAll('"','""')+'"';
const protectedNames=['users','services','doctor_services','doctor_tariff_profiles','departments','settings','beds','rooms','room_types','stock_items','recipes','recipe_items'];
export async function prepareCleanCopy(source,backupRoot){
 const suffix=Date.now()+'-'+randomUUID().slice(0,8),original=resolve(source);
 mkdirSync(backupRoot,{recursive:true});
 const saved=join(backupRoot,'before-patient-cleanup-'+suffix+'.sqlite');
 const file=join(dirname(original),'clinic-clean-'+suffix+'.sqlite');
 const read=new DatabaseSync(original,{readOnly:true});
 try{await backup(read,saved);await backup(read,file);}finally{read.close();}
 const db=new DatabaseSync(file);
 try{
  const tables=db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r=>r.name);
  const protectedTables=protectedNames.filter(t=>tables.includes(t));
  const preserved=new Map(protectedTables.map(t=>[t,JSON.stringify(db.prepare('SELECT * FROM '+q(t)+' ORDER BY rowid').all())]));
  db.exec('PRAGMA foreign_keys=ON; CREATE TEMP TABLE cleanup_rows(table_name TEXT,row_id INTEGER,PRIMARY KEY(table_name,row_id));');
  // Patients and ephemeral histories can contain patient names in JSON without foreign keys.
  for(const table of ['patients','crm_notifications','approval_requests','audit'])if(tables.includes(table))db.prepare('INSERT INTO cleanup_rows SELECT ?,rowid FROM '+q(table)).run(table);
  const links=[];
  for(const child of tables){
   const groups=new Map();for(const fk of db.prepare('PRAGMA foreign_key_list('+q(child)+')').all()){if(!groups.has(fk.id))groups.set(fk.id,[]);groups.get(fk.id).push(fk);}
   for(const keys of groups.values()){
    const parent=keys[0].table;
    const pk=db.prepare('PRAGMA table_info('+q(parent)+')').all().filter(c=>c.pk).sort((a,b)=>a.pk-b.pk);
    const condition=keys.map((k,i)=>'c.'+q(k.from)+'=p.'+q(k.to||pk[i]?.name||'rowid')).join(' AND ');
    links.push({child,parent,condition});
   }
  }
  let changes;
  do{changes=0;for(const {child,parent,condition} of links)changes+=Number(db.prepare('INSERT OR IGNORE INTO cleanup_rows SELECT ?,c.rowid FROM '+q(child)+' c JOIN '+q(parent)+' p ON '+condition+' JOIN cleanup_rows r ON r.table_name=? AND r.row_id=p.rowid').run(child,parent).changes);}while(changes);
  const deleted=db.prepare('SELECT table_name,COUNT(*) n FROM cleanup_rows GROUP BY table_name').all();
  if(deleted.some(r=>protectedTables.includes(r.table_name)))throw Error('Cleanup would affect configuration. Refusing to proceed.');
  const affected=new Set(deleted.map(r=>r.table_name));
  const triggers=db.prepare("SELECT name,tbl_name,sql FROM sqlite_master WHERE type='trigger'").all().filter(t=>affected.has(t.tbl_name));
  db.exec('BEGIN IMMEDIATE; PRAGMA defer_foreign_keys=ON;');
  try{
   for(const trigger of triggers)db.exec('DROP TRIGGER '+q(trigger.name));
   for(const {table_name:table} of deleted)db.prepare('DELETE FROM '+q(table)+' WHERE rowid IN(SELECT row_id FROM cleanup_rows WHERE table_name=?)').run(table);
   for(const trigger of triggers)db.exec(trigger.sql);
   for(const [table,before] of preserved)if(JSON.stringify(db.prepare('SELECT * FROM '+q(table)+' ORDER BY rowid').all())!==before)throw Error('Preserved configuration changed: '+table);
   if(db.prepare('PRAGMA foreign_key_check').all().length)throw Error('Foreign key verification failed');
   if(tables.includes('audit'))db.prepare('INSERT INTO audit(actor_id,actor_name,action,entity_id,created_at,details) VALUES(0,?,?,?,?,?)').run('Installer','patient.test_cleanup','database',new Date().toISOString(),JSON.stringify({backup:saved,counts:deleted}));
   db.exec('COMMIT;');
  }catch(error){db.exec('ROLLBACK;');throw error;}
  const retained=protectedTables.map(table=>({table,count:db.prepare('SELECT COUNT(*) n FROM '+q(table)).get().n}));
  return {file,backup:saved,original,deleted,retained};
 }finally{db.close();}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const args=Object.fromEntries(process.argv.slice(2).reduce((out,value,i,list)=>{if(i%2===0)out.push([value,list[i+1]]);return out;},[]));
 if(!args['--source']||!args['--backup-root']||!args['--report'])throw Error('source, backup-root and report are required');
 const report=await prepareCleanCopy(args['--source'],args['--backup-root']);writeFileSync(args['--report'],JSON.stringify(report,null,2));
 console.log('Patient test data removed in a NEW copy. Original database and full backup retained.');
}
