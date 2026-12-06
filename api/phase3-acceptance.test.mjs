import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {once} from 'node:events';
import {parseCSV} from './importer.mjs';
import {serializeCsv} from './csv-export.mjs';
import {modules} from './modules.mjs';
import {queuesFor,queuePath} from '../mobile/src/domain/department-workflows.js';

test('A04: complete ingestion, durable reports, export and concurrent confirmation',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fieldops-a04-'));
 const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(resolve=>listener.close(resolve));
 const real=process.env.FIELDOPS_REAL_PG_TEST_URL;
 const env={...process.env,DB_PATH:join(dir,'test.sqlite'),PORT:String(port),NODE_ENV:'development',SEED_DEMO:'true',DEMO_PASSWORD:'DemoPass2026!'};
 delete env.FIELDOPS_REAL_PG_TEST_URL;
 // Never use the live DATABASE_URL for acceptance fixtures.
 if(real){
  const url=new URL(real);
  assert.ok(process.env.GITHUB_ACTIONS==='true'&&['127.0.0.1','localhost'].includes(url.hostname)&&url.pathname==='/fieldops_ci','Real PostgreSQL acceptance is restricted to the isolated CI service');
  env.DATABASE_URL=real;env.SEED_DEMO='false';
  const {Pool}=await import('pg');const bcrypt=(await import('bcryptjs')).default;const pool=new Pool({connectionString:real});
  try{
   assert.equal(Number((await pool.query('SELECT count(*) FROM users')).rows[0].count),0,'CI database must be empty');
   await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',['A04 admin','admin@demo.local',bcrypt.hashSync('DemoPass2026!',12),'admin']);
  }finally{await pool.end()}
 }else if(!String(env.DATABASE_URL||'').startsWith('pg-mem://'))delete env.DATABASE_URL;
 const child=spawn(process.execPath,['api/server.mjs'],{env,stdio:['ignore','ignore','pipe']});let logs='';child.stderr.on('data',data=>{logs=(logs+data).slice(-6000)});
 t.after(async()=>{if(child.exitCode===null){child.kill();await once(child,'exit')}rmSync(dir,{recursive:true,force:true})});
 const base='http://127.0.0.1:'+port+'/api';
 async function request(path,token,method='GET',body){const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});const data=await response.json();return {status:response.status,data}}
 let ready=false;for(let n=0;n<150;n++){try{if((await request('/health')).status===200){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready,logs);
 const logged=await request('/login',null,'POST',{email:'admin@demo.local',password:'DemoPass2026!'});assert.equal(logged.status,200);const admin=logged.data.token;
 const preview=(module,csv,token=admin)=>request('/'+module+'/import/preview',token,'POST',{csv});
 const confirm=(module,csv,p,token=admin)=>request('/'+module+'/import',token,'POST',{csv,jobId:p.data.jobId,previewToken:p.data.previewToken,sourceName:'A04.csv'});
 const records=(module,q)=>request('/'+module+'/records?q='+encodeURIComponent(q),admin);
 const history=(module,token=admin)=>request('/'+module+'/import/history',token);
 const fixtures={
  operations:{location:'Kabul',description:'Site task',task_type:'Inspection',site_access:'Fixture access',safety_note:'Fixture safety',planned_date:'2020-01-02'},
  logistics:{origin:'Kabul',destination:'Herat',transport_mode:'Road',dispatch_date:'2020-01-01',expected_date:'2020-01-02',delivery_note:'Fixture delivery'},
  recruitment:{position:'Assistant',contact:'test@example.test',employment_type:'Contract',application_date:'2020-01-01',interview_date:'2020-01-02',interview_note:'Fixture interview'},
  inventory:{serial:'A04-SERIAL',location:'Kabul',asset_model:'Fixture model',asset_condition:'Good',maintenance_due:'2020-01-02'},
  support:{channel:'Email',description:'Support request',case_category:'Technical issue',resolution_due:'2020-01-02',resolution_note:'Fixture resolution'}
 };
 for(const [module,fields] of Object.entries(fixtures)){
  const initial=modules[module].statuses[0];
  const cols=['external_key','name',...Object.keys(fields),'status'];
  const oldKey='A04-'+module+'-existing',newKey='A04-'+module+'-new';
  const make=(key,name,override={})=>({external_key:key,name,...fields,status:initial,...override});
  const old=await request('/'+module+'/records',admin,'POST',make(oldKey,'Old name',{...(module==='inventory'?{serial:'A04-OLD-SERIAL'}:{})}));assert.equal(old.status,201,module);
  const oldRoute='/'+module+'/records/'+old.data.id;
  const goodOld=make(oldKey,'Updated name',{...(module==='inventory'?{serial:'A04-OLD-SERIAL'}:{})});
  const first=make(newKey,'First draft'),last=make(newKey,'دری، پښتو, "quoted"\nsecond line');
  const invalid=make('A04-'+module+'-invalid','Invalid',{[Object.keys(fields)[0]]:''});
  const csv=serializeCsv(cols,[goodOld,first,last,invalid],{bom:true})+'"A04-'+module+'-malformed","Short"\r\n';
  const p=await preview(module,csv);assert.equal(p.status,200,module);assert.deepEqual(p.data.counts,{inserted:1,updated:1,unchanged:0,rejected:2,superseded:1},module);
  assert.equal((await request(oldRoute,admin)).data.name,'Old name');assert.equal((await records(module,newKey)).data.total,0);
  const imported=await confirm(module,csv,p);assert.equal(imported.status,200,module);assert.equal(imported.data.rows.length,5);
  assert.equal((await request(oldRoute,admin)).data.name,'Updated name');const expanded=(await records(module,newKey)).data.records[0];assert.equal(expanded.name,last.name);for(const [key,value] of Object.entries(fields))assert.equal(expanded.payload[key],value,module+' '+key);
  const deadline=await request('/'+module+'/dashboard-records?metric=overdue&q=A04-',admin);assert.equal(deadline.status,200);assert.equal(deadline.data.total,2,module);for(const q of queuesFor(module,'admin')){const result=await request(queuePath(module,q),admin);assert.equal(result.status,200,module+' '+q.label)}
  const oldHeaders=['external_key','name',...Object.keys(fields).slice(0,2),'status'];const oldCsv=serializeCsv(oldHeaders,[last]);const preserved=await preview(module,oldCsv);assert.equal(preserved.status,200);assert.equal(preserved.data.counts.unchanged,1,module);
  const saved=await request('/'+module+'/import/history/'+imported.data.id,admin);assert.deepEqual(saved.data.rows,imported.data.rows);
  const p2=await preview(module,csv),repeat=await confirm(module,csv,p2);assert.equal(repeat.status,200);assert.equal(repeat.data.unchanged,2);assert.equal(repeat.data.inserted+repeat.data.updated,0);
  const version=(await request(oldRoute,admin)).data.version;
  for(const bad of ['',cols.join(','),cols.join(',')+',unexpected\nA,B,C,D,E,F',cols.join(',')+'\n"unterminated',cols.join(',')+'\n'+Array.from({length:1001},()=> 'A').join('\n'),'x\n'+'é'.repeat(250001)]){
   assert.equal((await preview(module,bad)).status,400,module);
  }
  assert.equal((await request(oldRoute,admin)).data.version,version);
  const analytics=await request('/'+module+'/analytics?days=7',admin);assert.equal(analytics.status,200);assert.ok(analytics.data.counts.all>=2);assert.ok(analytics.data.current.total>=2);assert.equal(analytics.data.daily.length,7);assert.ok(!Object.hasOwn(analytics.data,'payload'));const quality=await request('/'+module+'/analytics?days=30&issue=unassigned',admin);assert.equal(quality.status,200);assert.ok(quality.data.records.some(r=>r.external_key===newKey));assert.ok(quality.data.records.every(r=>!Object.hasOwn(r,'payload')));
  const custom=await fetch(base+'/'+module+'/export?format=report&columns=external_key,status&q=A04-',{headers:{Authorization:'Bearer '+admin}});assert.equal(custom.status,200);assert.deepEqual(parseCSV(await custom.text()).headers,['external_key','status']);assert.equal((await request('/'+module+'/export/preview?format=import&columns=external_key',admin)).status,400);
  const exported=await fetch(base+'/'+module+'/export?format=import&q=A04-',{headers:{Authorization:'Bearer '+admin}});assert.equal(exported.status,200);
  const parsed=parseCSV(await exported.text());assert.equal(parsed.rows.length,2,module);
  const newExport=await preview(module,serializeCsv(parsed.headers,parsed.rows.map(row=>Object.fromEntries(parsed.headers.map((key,i)=>[key,row.values[i]])))));assert.equal(newExport.status,200);assert.equal(newExport.data.counts.unchanged,2,module);
 }
 const employee=await request('/users',admin,'POST',{name:'A04 Employee',email:'a04@example.test',password:'TemporaryPass2026!',role:'employee',module:'support'});assert.equal(employee.status,201);
 const session=await request('/login',null,'POST',{email:'a04@example.test',password:'TemporaryPass2026!',field:'support'});assert.equal(session.status,200);
 const token=session.data.token;assert.equal((await request('/change-password',token,'POST',{currentPassword:'TemporaryPass2026!',newPassword:'PermanentPass2026!'})).status,200);
 const h='external_key,name,channel,description\r\n';
 assert.equal((await preview('support',h+'A,B,Email,C',token)).status,403);assert.equal((await history('support',token)).status,403);assert.equal((await request('/support/analytics',token)).status,403);
 for(const path of ['/users','/users/directory','/support/import/history/1','/support/import/history/1/report','/support/export/history','/support/export/preview','/admin/release-readiness','/admin/diagnostics'])assert.equal((await request(path,token)).status,403,path);
 assert.equal((await fetch(base+'/support/export',{headers:{Authorization:'Bearer '+token}})).status,403);
 const activity=await request('/support/activity?kind=import',admin);assert.equal(activity.status,200);assert.ok(activity.data.events.some(e=>e.meta.jobId&&e.kind==='import'));assert.equal((await request('/support/activity',token)).status,403);
 const before=(await history('support')).data.total;
 const same=h+'A04-RACE-SAME,Same,Email,Test';
 const samePreview=await preview('support',same);assert.equal(samePreview.status,200);
 // pg-mem is not a concurrency simulator. Real PG and SQLite exercise actual parallel HTTP requests.
 const emulate=String(env.DATABASE_URL||'').startsWith('pg-mem://');
 const parallel=async(a,b)=>emulate?[await a(),await b()]:Promise.all([a(),b()]);
 const sameResults=await parallel(()=>confirm('support',same,samePreview),()=>confirm('support',same,samePreview));
 assert.deepEqual(sameResults.map(x=>x.status),[200,200],JSON.stringify(sameResults));assert.equal(sameResults[0].data.id,sameResults[1].data.id);
 assert.equal((await history('support')).data.total,before+1);assert.equal((await records('support','A04-RACE-SAME')).data.total,1);
 const one=h+'A04-RACE-ONE,One,Email,Test\r\nA04-RACE-KEY,First,Email,Test';
 const two=h+'A04-RACE-TWO,Two,Email,Test\r\nA04-RACE-KEY,Second,Email,Test';
 const onePreview=await preview('support',one),twoPreview=await preview('support',two);
 const race=await parallel(()=>confirm('support',one,onePreview),()=>confirm('support',two,twoPreview));
 assert.deepEqual(race.map(x=>x.status).sort(),[200,409],JSON.stringify(race));assert.equal((await records('support','A04-RACE-KEY')).data.total,1);
 assert.equal((await records('support','A04-RACE-ONE')).data.total+(await records('support','A04-RACE-TWO')).data.total,1);
 assert.equal((await history('support')).data.total,before+2);
 const limitCsv=h+Array.from({length:1000},(_,i)=>'LIMIT-'+i+',Name,Email,Test').join('\n');
 const limit=await preview('support',limitCsv);assert.equal(limit.status,200);assert.equal(limit.data.counts.inserted,1000);
 assert.equal((await records('support','LIMIT-')).data.total,0);
});
