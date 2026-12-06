import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
import {performance} from 'node:perf_hooks';
import {modules} from './modules.mjs';
import {classify} from './mobile-dashboard.mjs';
import {recordFilters} from './record-filters.mjs';
import {reportExpired,retentionDays} from './retention.mjs';
test('report retention boundary and configurable default',()=>{
 assert.equal(retentionDays({NODE_ENV:'production'}),30);assert.equal(retentionDays({NODE_ENV:'development'}),0);
 assert.equal(retentionDays({FIELDOPS_REPORT_RETENTION_DAYS:'90'}),90);assert.throws(()=>retentionDays({FIELDOPS_REPORT_RETENTION_DAYS:'-1'}));
 const now=Date.parse('2026-12-05T00:00:00Z');
 assert.equal(reportExpired('2026-11-05 00:00:00',30,now),true);
 assert.equal(reportExpired('2026-11-05T00:00:01Z',30,now),false);
 assert.equal(reportExpired('2020-01-01T00:00:00Z',0,now),false);
});
test('5,000 fictitious records: scoped authenticated 20-record API pages and index plan',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'fieldops-perf-'));let server,db;
 // Never use any caller-supplied database or production data.
 delete process.env.DATABASE_URL;process.env.DB_PATH=join(dir,'fixture.sqlite');process.env.NODE_ENV='test';process.env.SEED_DEMO='true';process.env.DEMO_PASSWORD='DemoPass2026!';process.env.FIELDOPS_REPORT_RETENTION_DAYS='30';
 try{
  ({db}=await import('./db.mjs'));const {default:app}=await import('./server.mjs');
  await db.transaction(async()=>{
   db.exec('DELETE FROM records');
   const insert=db.prepare('INSERT INTO records(module,external_key,name,payload,status,assigned_to,archived_at) VALUES(?,?,?,?,?,?,?)');
   for(const [module,spec] of Object.entries(modules)){
    const employee=db.prepare('SELECT id FROM users WHERE module=? AND role=?').get(module,'employee');
    for(let j=0;j<1000;j++)insert.run(module,module+'-PERF-'+String(j).padStart(4,'0'),'Fictitious record '+j,JSON.stringify(module==='inventory'?{serial:'PERF-'+j}:{}),spec.statuses[j%spec.statuses.length],j%3===0?employee.id:null,j%10===0?'2026-01-01 00:00:00':null);
   }
  });
  assert.equal(db.prepare('SELECT count(*) n FROM records').get().n,5000);db.exec('ANALYZE');
  const employee=db.prepare("SELECT id FROM users WHERE module='operations' AND role='employee'").get();
  const selection=recordFilters('operations',{assignment:'mine'},employee);
  const plan=db.prepare('EXPLAIN QUERY PLAN SELECT * FROM records WHERE '+selection.where+' ORDER BY updated_at DESC,id DESC LIMIT 20').all(...selection.args);
  assert.ok(plan.some(r=>r.detail.includes('records_active_assignee_recent')),JSON.stringify(plan));console.log('Query plan:',plan.map(r=>r.detail).join('; '));
  // Compare query plan and elapsed SQLite time on the same fixture, before/after index.
  const sql='SELECT * FROM records WHERE '+selection.where+' ORDER BY updated_at DESC,id DESC LIMIT 20';
  const measure=()=>{const stmt=db.prepare(sql),start=performance.now();for(let j=0;j<100;j++)stmt.all(...selection.args);return +(performance.now()-start).toFixed(2)};
  const indexed=measure();db.exec('DROP INDEX records_active_assignee_recent');
  const baselinePlan=db.prepare('EXPLAIN QUERY PLAN '+sql).all(...selection.args);
  const baseline=measure();db.exec('CREATE INDEX records_active_assignee_recent ON records(module,assigned_to,updated_at DESC,id DESC) WHERE archived_at IS NULL');
  console.log(JSON.stringify({indexed100QueriesMs:indexed,baseline100QueriesMs:baseline,baselinePlan:baselinePlan.map(r=>r.detail)}));
  server=app.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port+'/api';
  const login=async(email)=>{const r=await fetch(base+'/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'DemoPass2026!'})});assert.equal(r.status,200);return (await r.json()).token};
  const admin=await login('admin@demo.local'),worker=await login('operations@demo.local');
  const samples=[];
  const list=async(path,token,measure=true)=>{const start=performance.now(),r=await fetch(base+path,{headers:{Authorization:'Bearer '+token}}),data=await r.json(),elapsed=performance.now()-start;assert.equal(r.status,200);assert.equal(data.records.length,20);if(measure)samples.push(elapsed);return data};
  for(const module of Object.keys(modules)){
   await list('/'+module+'/records',admin,false);
   for(let j=0;j<4;j++)await list('/'+module+'/records?page='+ (j+1),admin);
   await list('/'+module+'/records?status='+encodeURIComponent(modules[module].statuses[0]),admin);
   await list('/'+module+'/records?q=Fictitious',admin);
  }
  for(let j=0;j<5;j++){const data=await list('/operations/records?assignment=mine',worker);assert.ok(data.records.every(r=>String(r.assigned_to)===String(employee.id)))}
  // Common mobile queues use SQL pagination; verify realistic fixture totals and page size.
  for(const metric of ['all','outstanding','finished','inProgress']){
   const path='/operations/mobile-records?metric='+metric+'&view=records';
   const expected=db.prepare("SELECT * FROM records WHERE module='operations' AND archived_at IS NULL").all().filter(r=>classify('operations',r,'2026-12-06')[metric]).length;
   const data=await (await fetch(base+path,{headers:{Authorization:'Bearer '+worker}})).json();
   assert.equal(data.total,expected);assert.equal(data.records.length,Math.min(expected,20));
  }
  const scan=await (await fetch(base+'/operations/mobile-records?q=Fictitious&view=records&page=12',{headers:{Authorization:'Bearer '+worker}})).json();assert.equal(scan.total,900);assert.equal(scan.records.length,20);assert.equal(new Set(scan.records.map(r=>r.id)).size,20);const diag=await (await fetch(base+'/admin/diagnostics',{headers:{Authorization:'Bearer '+admin}})).json();assert.equal(diag.readBudget.active,0);assert.ok(diag.readBudget.peak>=1);assert.equal(diag.database.pool,null);
  const denied=await fetch(base+'/support/records',{headers:{Authorization:'Bearer '+worker}});assert.equal(denied.status,403);
  samples.sort((a,b)=>a-b);const p95=samples[Math.ceil(samples.length*.95)-1],max=samples.at(-1);
  console.log('PERFORMANCE '+JSON.stringify({records:5000,samples:samples.length,p50Ms:+samples[Math.floor(samples.length/2)].toFixed(2),p95Ms:+p95.toFixed(2),maxMs:+max.toFixed(2)}));
  assert.ok(max<1000,'List exceeded 1 second: '+max);
  // Expired report access must not expose row contents or destroy job metadata.
  const actor=db.prepare("SELECT id FROM users WHERE role='admin'").get();
  const old=db.prepare('INSERT INTO imports(module,actor_id,inserted,updated,rejected,errors,row_report,created_at) VALUES(?,?,?,?,?,?,?,?)').run('operations',actor.id,1,0,1,'[{"line":2,"message":"private fixture"}]','[{"name":"private fixture"}]','2020-01-01 00:00:00');
  const headers={Authorization:'Bearer '+admin};
  const detail=await (await fetch(base+'/operations/import/history/'+old.lastInsertRowid,{headers})).json();assert.equal(detail.report_expired,true);assert.equal(detail.inserted,1);assert.equal(detail.rows,null);assert.deepEqual(detail.errors,[]);
  assert.equal((await fetch(base+'/operations/import/history/'+old.lastInsertRowid+'/report',{headers})).status,410);
  assert.ok(db.prepare('SELECT row_report FROM imports WHERE id=?').get(old.lastInsertRowid).row_report,'physical report preserved');
 }finally{if(server){server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}db?.close();rmSync(dir,{recursive:true,force:true})}
});
