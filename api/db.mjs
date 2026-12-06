import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import bcrypt from 'bcryptjs';
import {keys,modules} from './modules.mjs';
import {validateDatabaseEnvironment} from './security.mjs';
const location=process.env.DB_PATH||'api/data/fieldops.sqlite';
validateDatabaseEnvironment();
const seedDemo=process.env.NODE_ENV!=='production'&&process.env.SEED_DEMO!=='false';
if(!process.env.DATABASE_URL&&location!==':memory:')mkdirSync(dirname(resolve(location)),{recursive:true});
export const db=process.env.DATABASE_URL?await (await import('./postgres.mjs')).createPostgresDb(process.env.DATABASE_URL):new DatabaseSync(location);
if(process.env.DATABASE_URL&&process.env.DATABASE_URL.startsWith('pg-mem://')&&seedDemo){
 const password=process.env.DEMO_PASSWORD||'DemoPass2026!';
 const insert=db.prepare('INSERT INTO users(name,email,password_hash,role,module) VALUES(?,?,?,?,?)');
 await insert.run('Demo Admin','admin@demo.local',bcrypt.hashSync(password,12),'admin',null);
 for(const key of keys)await insert.run(`${key[0].toUpperCase()+key.slice(1)} Employee`,`${key}@demo.local`,bcrypt.hashSync(password,12),'employee',key);
 const record=db.prepare('INSERT INTO records(module,external_key,name,payload,status) VALUES(?,?,?,?,?)');
 for(const [module,key,name,payload] of [
  ['operations','OPS-100','Kabul field visit',{location:'Sharenaw, Kabul',priority:'High'}],
  ['logistics','SHP-200','Medical supplies delivery',{origin:'Kabul',destination:'Herat'}]
 ])await record.run(module,key,name,JSON.stringify(payload),modules[module].statuses[0]);
}
if(!process.env.DATABASE_URL){
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','manager','employee')), module TEXT, active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS records(id INTEGER PRIMARY KEY, module TEXT NOT NULL, external_key TEXT NOT NULL, name TEXT NOT NULL, payload TEXT NOT NULL DEFAULT '{}', status TEXT NOT NULL, assigned_to INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(module,external_key));
CREATE INDEX IF NOT EXISTS records_lookup ON records(module,status,name);
CREATE TABLE IF NOT EXISTS imports(id INTEGER PRIMARY KEY, module TEXT NOT NULL, actor_id INTEGER NOT NULL REFERENCES users(id), inserted INTEGER NOT NULL, updated INTEGER NOT NULL, rejected INTEGER NOT NULL, errors TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY, module TEXT NOT NULL, record_id INTEGER, actor_id INTEGER NOT NULL REFERENCES users(id), action TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);`);
// Preserve legacy records; if duplicate serials exist, fail clearly rather than deleting data.
db.exec(`CREATE UNIQUE INDEX IF NOT EXISTS inventory_serial_unique ON records (lower(trim(json_extract(payload,'$.serial')))) WHERE module='inventory' AND NULLIF(trim(json_extract(payload,'$.serial')),'') IS NOT NULL;`);
const recordColumns=db.prepare("PRAGMA table_info(records)").all().map(column=>column.name);
if(!recordColumns.includes('version'))db.exec('ALTER TABLE records ADD COLUMN version INTEGER NOT NULL DEFAULT 1');
if(!recordColumns.includes('archived_at'))db.exec('ALTER TABLE records ADD COLUMN archived_at TEXT');
db.exec('CREATE INDEX IF NOT EXISTS records_archive_lookup ON records(module,archived_at)');
db.exec(`CREATE INDEX IF NOT EXISTS records_module_recent ON records(module,updated_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS records_active_recent ON records(module,updated_at DESC,id DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS records_active_assignee_recent ON records(module,assigned_to,updated_at DESC,id DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS records_active_status_recent ON records(module,status,updated_at DESC,id DESC) WHERE archived_at IS NULL;
CREATE INDEX IF NOT EXISTS sessions_user_expiry ON sessions(user_id,expires_at);
CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);`);
const auditColumns=db.prepare("PRAGMA table_info(audit)").all().map(column=>column.name);
if(!auditColumns.includes('event_kind'))db.exec('ALTER TABLE audit ADD COLUMN event_kind TEXT');
if(!auditColumns.includes('change_details'))db.exec('ALTER TABLE audit ADD COLUMN change_details TEXT');
if(!auditColumns.includes('actor_name'))db.exec('ALTER TABLE audit ADD COLUMN actor_name TEXT');
if(!auditColumns.includes('actor_role'))db.exec('ALTER TABLE audit ADD COLUMN actor_role TEXT');
db.exec('CREATE INDEX IF NOT EXISTS audit_module_order ON audit(module,id); CREATE INDEX IF NOT EXISTS audit_record_order ON audit(module,record_id,id); CREATE INDEX IF NOT EXISTS audit_actor_order ON audit(module,actor_id,id);');
const importColumns=db.prepare("PRAGMA table_info(imports)").all().map(column=>column.name);
for(const [name,type] of [['job_key','TEXT'],['request_hash','TEXT'],['unchanged','INTEGER'],['superseded','INTEGER'],['row_report','TEXT'],['source_name','TEXT']])if(!importColumns.includes(name))db.exec('ALTER TABLE imports ADD COLUMN '+name+' '+type);
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS imports_job_key_unique ON imports(job_key); CREATE INDEX IF NOT EXISTS imports_module_history ON imports(module,id);');
const columns=db.prepare("PRAGMA table_info(users)").all().map(column=>column.name);
if(!columns.includes('must_change_password'))db.exec('ALTER TABLE users ADD COLUMN must_change_password INTEGER NOT NULL DEFAULT 0');
if(!columns.includes('account_version'))db.exec('ALTER TABLE users ADD COLUMN account_version INTEGER NOT NULL DEFAULT 1');
if(!columns.includes('last_login_at'))db.exec('ALTER TABLE users ADD COLUMN last_login_at TEXT');
if(!columns.includes('locale'))db.exec("ALTER TABLE users ADD COLUMN locale TEXT NOT NULL DEFAULT 'en'");
if(!db.prepare('SELECT id FROM users LIMIT 1').get() && seedDemo){
 const password=process.env.DEMO_PASSWORD||'DemoPass2026!';
 const insert=db.prepare('INSERT INTO users(name,email,password_hash,role,module) VALUES(?,?,?,?,?)');
 insert.run('Demo Admin','admin@demo.local',bcrypt.hashSync(password,12),'admin',null);
 for(const key of keys) insert.run(`${key[0].toUpperCase()+key.slice(1)} Employee`,`${key}@demo.local`,bcrypt.hashSync(password,12),'employee',key);
 const record=db.prepare('INSERT INTO records(module,external_key,name,payload,status) VALUES(?,?,?,?,?)');
 const examples={operations:[['OPS-100','Kabul field visit',{location:'Sharenaw, Kabul',contact:'Site coordinator',priority:'High',description:'Fictitious site inspection',planned_date:'2026-12-05'}]],logistics:[['SHP-200','Medical supplies delivery',{origin:'Kabul',destination:'Herat',driver:'Unassigned'}]],recruitment:[['APP-300','Sample Candidate',{position:'Software Engineer',contact:'sample@example.test',source:'Career page'}]],inventory:[['AST-400','Laptop 014',{serial:'SN-DEMO-014',location:'Kabul office',holder:'Unassigned'}]],support:[['CASE-500','Website access request',{contact:'sample@example.test',channel:'Email',description:'Cannot open account page'}]]};
 for(const [module,rows] of Object.entries(examples))for(const [key,name,payload] of rows)record.run(module,key,name,JSON.stringify(payload),modules[module].statuses[0]);
}
db.exec("CREATE TABLE IF NOT EXISTS notification_reads(user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,notice_key TEXT NOT NULL,read_at BIGINT NOT NULL,PRIMARY KEY(user_id,notice_key));\nCREATE INDEX IF NOT EXISTS notification_reads_age ON notification_reads(read_at);\nCREATE TABLE IF NOT EXISTS mobile_push_devices(push_token TEXT PRIMARY KEY,session_hash TEXT NOT NULL UNIQUE REFERENCES sessions(token_hash) ON DELETE CASCADE,seen_keys TEXT NOT NULL,checked_at BIGINT NOT NULL DEFAULT 0,ticket_id TEXT,ticket_at BIGINT);\nCREATE INDEX IF NOT EXISTS mobile_push_check ON mobile_push_devices(checked_at);\n");
db.exec("CREATE TABLE IF NOT EXISTS record_attachments(\n id TEXT PRIMARY KEY, record_id BIGINT NOT NULL REFERENCES records(id) ON DELETE CASCADE,\n uploader_id BIGINT NOT NULL REFERENCES users(id), file_name TEXT NOT NULL, mime TEXT NOT NULL,\n byte_size INTEGER NOT NULL CHECK(byte_size>0 AND byte_size<=2097152),\n digest TEXT NOT NULL, content_base64 TEXT NOT NULL, created_at BIGINT NOT NULL,\n UNIQUE(record_id,digest)\n);\nCREATE INDEX IF NOT EXISTS record_attachments_record ON record_attachments(record_id,created_at);\n");
db.exec("CREATE TABLE IF NOT EXISTS organization_setup (\n id INTEGER PRIMARY KEY CHECK(id=1), name TEXT NOT NULL, pilot_departments TEXT NOT NULL,\n pilot_stage TEXT NOT NULL CHECK(pilot_stage IN ('planning','pilot','review','closed')),\n version INTEGER NOT NULL DEFAULT 1, updated_by BIGINT REFERENCES users(id), updated_at BIGINT NOT NULL DEFAULT 0\n);\nCREATE TABLE IF NOT EXISTS onboarding_checks (\n user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,\n account_version INTEGER NOT NULL, check_key TEXT NOT NULL, completed_at BIGINT NOT NULL,\n PRIMARY KEY(user_id,account_version,check_key)\n);\nCREATE TABLE IF NOT EXISTS pilot_feedback (\n id TEXT PRIMARY KEY, author_id BIGINT NOT NULL REFERENCES users(id), module TEXT,\n category TEXT NOT NULL CHECK(category IN ('bug','usability','workflow','training','other')),\n message TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('open','reviewing','resolved')),\n version INTEGER NOT NULL DEFAULT 1, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL,\n reviewed_by BIGINT REFERENCES users(id)\n);\nCREATE INDEX IF NOT EXISTS pilot_feedback_author_recent ON pilot_feedback(author_id,created_at);\nCREATE INDEX IF NOT EXISTS pilot_feedback_status_recent ON pilot_feedback(status,created_at);\nINSERT INTO organization_setup(id,name,pilot_departments,pilot_stage) VALUES(1,'HPL','[]','planning') ON CONFLICT(id) DO NOTHING;\n");
let pending=Promise.resolve();
db.transaction=work=>{
 const run=pending.then(async()=>{db.exec('BEGIN IMMEDIATE');try{const value=await work();db.exec('COMMIT');return value}catch(error){db.exec('ROLLBACK');throw error}});
 pending=run.catch(()=>{});return run;
};
}
