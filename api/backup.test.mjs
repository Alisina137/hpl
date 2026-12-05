import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {createBackup,restoreBackup} from '../scripts/sqlite-backup.mjs';
test('encrypted SQLite backup restores isolated fixture, rejects tampering, removes sessions and refuses overwrite',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'fieldops-drill-')),source=join(dir,'source.sqlite'),encrypted=join(dir,'backup.fieldops'),restored=join(dir,'restored.sqlite'),pass='test-only-backup-passphrase-2026';
 let db;
 try{
  db=new DatabaseSync(source);db.exec("PRAGMA journal_mode=WAL; CREATE TABLE users(id INTEGER); CREATE TABLE records(id INTEGER,name TEXT); CREATE TABLE imports(id INTEGER); CREATE TABLE audit(id INTEGER); CREATE TABLE sessions(token_hash TEXT); INSERT INTO users VALUES(1); INSERT INTO records VALUES(1,'fictitious private fixture'); INSERT INTO imports VALUES(1); INSERT INTO audit VALUES(1); INSERT INTO sessions VALUES('invalid-fixture-token');");
  await createBackup(source,encrypted,pass);
  const data=await readFile(encrypted);assert.equal(data.includes(Buffer.from('fictitious private fixture')),false);
  await assert.rejects(restoreBackup(encrypted,restored,'wrong-backup-passphrase-2026'));
  const corrupt=Buffer.from(data);corrupt[corrupt.length-1]^=1;const bad=join(dir,'bad.fieldops');await writeFile(bad,corrupt);
  await assert.rejects(restoreBackup(bad,restored,pass));
  await restoreBackup(encrypted,restored,pass);
  const copy=new DatabaseSync(restored,{readOnly:true});try{assert.equal(copy.prepare('SELECT name FROM records').get().name,'fictitious private fixture');assert.equal(copy.prepare('SELECT count(*) n FROM sessions').get().n,0);for(const table of ['users','imports','audit'])assert.equal(copy.prepare('SELECT count(*) n FROM '+table).get().n,1)}finally{copy.close()}
  assert.equal(db.prepare('SELECT count(*) n FROM sessions').get().n,1);
  await assert.rejects(restoreBackup(encrypted,restored,pass),e=>e.code==='EEXIST');
  await assert.rejects(createBackup(source,encrypted,pass),e=>e.code==='EEXIST');
 }finally{db?.close();await rm(dir,{recursive:true,force:true})}
});
