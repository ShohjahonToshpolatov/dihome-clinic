// Public directory data is a starting catalogue, not a verified employee roster.
export const departments = [
  ['cardiology','Kardiologiya','user_confirmed'],['lor','LOR','catalogue'],['therapy','Terapiya','catalogue'],
  ['surgery','Jarrohlik','catalogue'],['phlebology','Flebologiya','catalogue'],['anesthesiology','Anesteziologiya','catalogue'],
  ['laboratory','Laboratoriya','catalogue'],['ultrasound','UZI va funksional diagnostika','catalogue'],
  ['gastroenterology','Gastroenterologiya','catalogue'],['gynecology','Ginekologiya','catalogue'],['neurology','Nevrologiya','catalogue'],['ophthalmology','Oftalmologiya','catalogue'],
  ['pediatrics','Pediatriya','catalogue'],['dentistry','Stomatologiya','catalogue'],
  ['endocrinology','Endokrinologiya','user_confirmed'],['traumatology','Travmatologiya','user_confirmed'],
  ['proctology','Proktologiya','user_confirmed'],['urology','Urologiya','user_confirmed']
];
export const diagnostics = [
  ['Oshqozon osti bezi UZI',80000],['Taloq UZI',80000],['Siydik pufagi UZI',100000],['Siydik pufagi va prostata UZI',150000],
  ['Qalqonsimon bez UZI',150000],['Buyraklar UZI',150000],['Homiladorlik UZI — I trimestr',170000],['Bachadon UZI',170000],
  ['Neyrosonografiya',180000],['Jigar va o‘t pufagi UZI',180000],['Transvaginal UZI',200000],['Sut bezlari UZI',220000],
  ['Oyoq tomirlari doppleri',250000],['Homiladorlik UZI — II trimestr',250000],['Qorin bo‘shlig‘i UZI',260000],
  ['Homiladorlik UZI — III trimestr',300000],['Dopplerografiya',300000],['Exo-KG',300000],['Kompleks qorin UZI',600000]
];

export function extendSchema(c) {
  c.db.exec(`
    CREATE TABLE IF NOT EXISTS departments(code TEXT PRIMARY KEY,name TEXT NOT NULL,source_status TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS clinical_orders(id INTEGER PRIMARY KEY,number TEXT UNIQUE NOT NULL,patient_id INTEGER NOT NULL REFERENCES patients(id),service_id INTEGER NOT NULL REFERENCES services(id),kind TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'ordered',notes TEXT NOT NULL DEFAULT '',ordered_by INTEGER NOT NULL REFERENCES users(id),assigned_to INTEGER REFERENCES users(id),request_id TEXT UNIQUE NOT NULL,created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS order_results(id INTEGER PRIMARY KEY,order_id INTEGER NOT NULL REFERENCES clinical_orders(id),version INTEGER NOT NULL,summary TEXT NOT NULL,measurements TEXT NOT NULL,amendment_reason TEXT NOT NULL DEFAULT '',actor_id INTEGER NOT NULL REFERENCES users(id),created_at TEXT NOT NULL,UNIQUE(order_id,version));
    CREATE TABLE IF NOT EXISTS prescriptions(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),appointment_id INTEGER NOT NULL REFERENCES appointments(id),doctor_id INTEGER NOT NULL REFERENCES users(id),medicines TEXT NOT NULL,instructions TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS vitals(id INTEGER PRIMARY KEY,patient_id INTEGER NOT NULL REFERENCES patients(id),systolic REAL,diastolic REAL,pulse REAL,temperature REAL,spo2 REAL,weight REAL,actor_id INTEGER NOT NULL REFERENCES users(id),created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS cash_shifts(id INTEGER PRIMARY KEY,actor_id INTEGER NOT NULL REFERENCES users(id),opening_amount INTEGER NOT NULL,opened_at TEXT NOT NULL,closed_at TEXT,counted_amount INTEGER,expected_amount INTEGER,difference INTEGER,note TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'open');
    CREATE UNIQUE INDEX IF NOT EXISTS one_open_cash_shift ON cash_shifts(actor_id) WHERE status='open';
    CREATE TABLE IF NOT EXISTS receipt_snapshots(payment_id INTEGER PRIMARY KEY REFERENCES payments(id),number TEXT UNIQUE NOT NULL,snapshot TEXT NOT NULL,created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS charge_voids(charge_id INTEGER PRIMARY KEY REFERENCES charges(id),reason TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES users(id),created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS note_versions(id INTEGER PRIMARY KEY,note_id INTEGER NOT NULL REFERENCES notes(id),snapshot TEXT NOT NULL,actor_id INTEGER NOT NULL REFERENCES users(id),created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS order_worklist ON clinical_orders(kind,status,created_at);
    CREATE INDEX IF NOT EXISTS prescription_patient ON prescriptions(patient_id);
    CREATE INDEX IF NOT EXISTS vitals_patient ON vitals(patient_id);`);
  const columns = {
    users:{must_change_password:'INTEGER NOT NULL DEFAULT 0',department_code:"TEXT NOT NULL DEFAULT ''",source_status:"TEXT NOT NULL DEFAULT 'manual'",work_start:"TEXT NOT NULL DEFAULT '09:00'",work_end:"TEXT NOT NULL DEFAULT '20:00'",work_days:"TEXT NOT NULL DEFAULT '0,1,2,3,4,5,6'"},
    services:{department_code:"TEXT NOT NULL DEFAULT ''",kind:"TEXT NOT NULL DEFAULT 'procedure'",source_status:"TEXT NOT NULL DEFAULT 'manual'"},
    payments:{shift_id:'INTEGER REFERENCES cash_shifts(id)'},
    audit:{details:"TEXT NOT NULL DEFAULT '{}'"},
    expenses:{shift_id:'INTEGER REFERENCES cash_shifts(id)',method:"TEXT NOT NULL DEFAULT 'transfer'"}
  };
  for(const [table, additions] of Object.entries(columns)) {
    const known = new Set(c.all(`PRAGMA table_info(${table})`).map(row=>row.name));
    for(const [name,type] of Object.entries(additions)) if(!known.has(name)) c.db.exec(`ALTER TABLE ${table} ADD COLUMN ${name} ${type}`);
  }
  c.db.exec(`CREATE TABLE IF NOT EXISTS approval_requests(id INTEGER PRIMARY KEY,type TEXT NOT NULL,payload TEXT NOT NULL,request_id TEXT UNIQUE NOT NULL,requested_by INTEGER NOT NULL REFERENCES users(id),reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',reviewed_by INTEGER REFERENCES users(id),reviewed_at TEXT,review_note TEXT NOT NULL DEFAULT '',executed_at TEXT,execution_id INTEGER,created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS approval_worklist ON approval_requests(status,requested_by);`);
  for(const table of ['audit','payments','charges','expenses','stock_moves','receipt_snapshots','charge_voids','note_versions','order_results']) {
    for(const operation of ['UPDATE','DELETE']) c.db.exec(`CREATE TRIGGER IF NOT EXISTS immutable_${table}_${operation.toLowerCase()} BEFORE ${operation} ON ${table} BEGIN SELECT RAISE(ABORT,'immutable_record'); END;`);
  }

}

function applyBaseDiHomeProfile(c) {
  // New catalogue categories may be added without overwriting configured departments.
  for(const d of departments) c.run('INSERT OR IGNORE INTO departments VALUES(?,?,?)',...d);
  if(c.get("SELECT value FROM settings WHERE key='dihome_profile_v1'")) return;
  c.tx(()=>{
    const values={clinic_name:'DiHome Medical Hospital',phone:'+998 50 012 23 39',address:'Toshkent, Chilonzor tumani, Kichik halqa yo‘li, 43-uy',brand_name:'DiHome',receipt_paper:'80',profile_status:'configuration',currency:'UZS'};
    for(const [key,value] of Object.entries(values)) c.run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',key,value);
    c.run("UPDATE users SET department_code='lor',name=CASE WHEN name='Dr. Aziz Rahimov' THEN 'LOR shifokori' ELSE name END,source_status='demo' WHERE username='doctor'");
    c.run("UPDATE users SET department_code='therapy',name=CASE WHEN name='Dr. Umida Sobirova' THEN 'Xidoyat Ashrapovna' ELSE name END,source_status='catalogue',work_start='08:00',work_end='15:00' WHERE username='doctor2'");
    const staff=[
      ['cardiolog','Mukaddas Arzikulov','doctor','Kardiolog','cardiology','user_confirmed','09:00','20:00'],
      ['surgeon','Abdullayev Dilmurod Abdullayevich','doctor','Jarroh','surgery','catalogue','09:00','20:00'],
      ['phlebologist','Anartayev Boburmirzo','doctor','Flebolog','phlebology','catalogue','10:00','19:00'],
      ['anesthesiologist','Atakulov Zaynobidin','doctor','Anesteziolog-reanimatolog','anesthesiology','catalogue','09:00','17:00'],
      ['laboratory','Sotiboldiyev Durbek','laboratory','Laborant shifokor','laboratory','catalogue','08:00','20:00'],
      ['diagnostics','UZI mutaxassisi','diagnostics','Diagnostika','ultrasound','demo','09:00','20:00']
    ];
    for(const u of (c.production ? [] : staff)) c.run("INSERT OR IGNORE INTO users(username,name,role,specialty,department_code,source_status,work_start,work_end,work_days) VALUES(?,?,?,?,?,?,?,?,'1,2,3,4,5,6')",...u);
    // Preserve already posted service prices; only classify the old demo catalogue.
    for(const [name,dept,kind] of [['LOR konsultatsiyasi','lor','consultation'],['Terapevt konsultatsiyasi','therapy','consultation'],['Umumiy qon tahlili','laboratory','laboratory'],['UZI tekshiruvi','ultrasound','diagnostic'],['Muolaja','therapy','procedure']]) c.run('UPDATE services SET department_code=?,kind=?,source_status=? WHERE name=?',dept,kind,'demo',name);
    const add=(name,price,dept,kind,status='catalogue')=>{
      if(!c.get('SELECT id FROM services WHERE name=?',name)) c.run('INSERT INTO services(name,price,department_code,kind,source_status) VALUES(?,?,?,?,?)',name,price,dept,kind,status);
    };
    for(const [dept,name,price] of [['cardiology','Kardiolog konsultatsiyasi',250000],['therapy','Terapevt konsultatsiyasi',250000],['surgery','Jarroh konsultatsiyasi',250000],['phlebology','Flebolog konsultatsiyasi',250000],['anesthesiology','Anesteziolog konsultatsiyasi',250000],['lor','LOR konsultatsiyasi',0]]) add(name,price,dept,'consultation',price?'catalogue':'unconfirmed');
    for(const [name,price] of diagnostics) add(name,price,'ultrasound','diagnostic');
    add('Umumiy qon tahlili',60000,'laboratory','laboratory','demo');
    add('Umumiy siydik tahlili',50000,'laboratory','laboratory','demo');
    add('Biokimyoviy tahlil',100000,'laboratory','laboratory','demo');
    c.run("INSERT INTO settings VALUES('dihome_profile_v1','1')");
  });
}

// User-supplied clinic poster confirms the specialties, not doctors or tariffs.
export function applyDiHomeProfile(c) {
  applyBaseDiHomeProfile(c);
  if(c.get("SELECT value FROM settings WHERE key='dihome_banner_v1'")) return;
  c.tx(()=>{
    const consultations=[['endocrinology','Endokrinolog konsultatsiyasi'],['traumatology','Travmatolog konsultatsiyasi'],['proctology','Proktolog konsultatsiyasi'],['urology','Urolog konsultatsiyasi'],['neurology','Nevrolog konsultatsiyasi'],['gynecology','Ginekolog konsultatsiyasi'],['pediatrics','Pediatr konsultatsiyasi']];
    for(const [department,name] of consultations) {
      if(!c.get('SELECT id FROM services WHERE name=?',name)) c.run("INSERT INTO services(name,price,active,department_code,kind,source_status) VALUES(?,0,0,?,'consultation','unconfirmed')",name,department);
    }
    c.run("INSERT INTO settings VALUES('dihome_banner_v1','1')");
  });
}
