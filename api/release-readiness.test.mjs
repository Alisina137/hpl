import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {modules} from './modules.mjs';
import {buildImportPlan} from './import-preview.mjs';
test('production refuses SQLite and never creates a fallback database',()=>{
 const dir=mkdtempSync(join(tmpdir(),'fieldops-production-'));
 try{
  const env={...process.env,NODE_ENV:'production',DB_PATH:join(dir,'fixture.sqlite')};delete env.DATABASE_URL;delete env.SEED_DEMO;
  const result=spawnSync(process.execPath,['--input-type=module','-e',"import {db} from './api/db.mjs';if(db.prepare('SELECT count(*) n FROM users').get().n!==0)process.exit(2);db.close()"],{env,encoding:'utf8'});
  assert.notEqual(result.status,0);assert.match(result.stderr,/Production requires a PostgreSQL DATABASE_URL/);assert.equal(existsSync(env.DB_PATH),false);
  const refused=spawnSync(process.execPath,['--input-type=module','-e',"await import('./api/db.mjs')"],{env:{...env,SEED_DEMO:'true'},encoding:'utf8'});assert.notEqual(refused.status,0);assert.match(refused.stderr,/Demo seeding is forbidden/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('all downloadable demo CSVs have two inserts, one superseded row, one rejection, and safe replay',()=>{
 for(const module of Object.keys(modules)){
  const csv=readFileSync(new URL('../demo/samples/'+module+'.csv',import.meta.url),'utf8');
  const first=buildImportPlan(module,csv,[],1);
  assert.deepEqual(first.counts,{inserted:2,updated:0,unchanged:0,rejected:1,superseded:1},module);
  const existing=first.changes.map(({row},i)=>({...row,id:i+1,version:1,payload:JSON.stringify(row.payload),archived_at:null}));
  const repeat=buildImportPlan(module,csv,existing,1);
  assert.deepEqual(repeat.counts,{inserted:0,updated:0,unchanged:2,rejected:1,superseded:1},module);
 }
});
