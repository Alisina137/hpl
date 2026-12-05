import test from 'node:test';
import assert from 'node:assert/strict';
import {classify,kabulDay,dashboardSummary} from './mobile-dashboard.mjs';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {once} from 'node:events';
test('Kabul day boundary, valid deadlines and module-specific completion',()=>{
 assert.equal(kabulDay(new Date('2026-12-05T19:29:59Z')),'2026-12-05');assert.equal(kabulDay(new Date('2026-12-05T19:30:00Z')),'2026-12-06');
 const day='2026-12-06',row={status:'Assigned',assigned_to:1,payload:{planned_date:'2026-12-05',priority:'High'}};
 assert.equal(classify('operations',row,day).overdue,true);assert.equal(classify('operations',{...row,status:'Completed'},day).overdue,false);
 assert.equal(classify('operations',{...row,payload:{planned_date:day}},day).dueToday,true);
 assert.equal(classify('operations',{...row,payload:{planned_date:'2026-12-13'}},day).upcoming,true);
 assert.equal(classify('operations',{...row,payload:{planned_date:'2026-12-14'}},day).upcoming,false);
 assert.equal(classify('operations',{...row,payload:{planned_date:'2026-02-30'}},day).deadline,null);
 assert.equal(classify('inventory',{status:'Available',payload:{acquisition_date:'2020-01-01'}},day).overdue,false);
 assert.equal(classify('recruitment',{status:'Rejected',payload:{interview_date:day}},day).finished,true);
 assert.equal(classify('logistics',{status:'Exception',payload:{}},day).attention,true);
 assert.equal(classify('support',{status:'Resolved',payload:{priority:'High'}},day).attention,false);
});
test('authenticated dashboard and drilldown share counts; exclude archived and other employees',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'fieldops-dashboard-'));let db,server;
 delete process.env.DATABASE_URL;process.env.DB_PATH=join(dir,'fixture.sqlite');process.env.NODE_ENV='test';process.env.SEED_DEMO='true';process.env.DEMO_PASSWORD='DemoPass2026!';
 try{
  ({db}=await import('./db.mjs'));const {default:app}=await import('./server.mjs');
  const employee=db.prepare("SELECT id FROM users WHERE email='operations@demo.local'").get();
  const manager=db.prepare("INSERT INTO users(name,email,password_hash,role,module) SELECT 'Fixture Manager','manager@example.test',password_hash,'manager','operations' FROM users WHERE id=?").run(employee.id);
  const other=db.prepare("INSERT INTO users(name,email,password_hash,role,module) SELECT 'Other Worker','other@example.test',password_hash,'employee','operations' FROM users WHERE id=?").run(employee.id);
  db.exec('DELETE FROM records');
  const insert=db.prepare('INSERT INTO records(module,external_key,name,payload,status,assigned_to,archived_at) VALUES(?,?,?,?,?,?,?)');
  const today=kabulDay();
  for(const [id,status,owner,date,archive] of [['A','Assigned',employee.id,today,null],['B','In progress',employee.id,'2020-01-01',null],['C','Completed',employee.id,'2020-01-01',null],['D','Open',null,today,null],['E','Assigned',other.lastInsertRowid,today,null],['F','Assigned',employee.id,today,'2020-01-01']]){
   insert.run('operations',id,'Fixture '+id,JSON.stringify({planned_date:date}),status,owner,archive);
  }
  server=app.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port+'/api';
  const login=async email=>{const r=await fetch(base+'/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'DemoPass2026!'})});assert.equal(r.status,200);return (await r.json()).token};
  const get=async(path,token,status=200)=>{const r=await fetch(base+path,{headers:{Authorization:'Bearer '+token}});assert.equal(r.status,status,path);return r.json()};
  const worker=await login('operations@demo.local'),boss=await login('manager@example.test'),admin=await login('admin@demo.local');
  const own=await get('/operations/dashboard',worker);assert.equal(own.counts.all,3);assert.equal(own.counts.dueToday,1);assert.equal(own.counts.overdue,1);assert.equal(own.counts.finished,1);assert.equal(own.staff,null);assert.deepEqual(own.workload,[]);
  for(const metric of ['all','dueToday','overdue','finished','attention','inProgress']){const list=await get('/operations/dashboard-records?metric='+metric,worker);assert.equal(list.total,own.counts[metric]);assert.ok(list.records.every(r=>String(r.assigned_to)===String(employee.id)&&!r.archived_at))}
  const dept=await get('/operations/dashboard',boss);assert.equal(dept.counts.all,5);assert.equal(dept.counts.unassigned,1);assert.equal(dept.staff.employees,2);assert.equal(dept.workload[0].outstanding,2);
  const org=await get('/mobile-dashboard',admin);assert.equal(org.counts.all,5);assert.equal(org.departments.operations.counts.dueToday,3);assert.equal(Object.keys(org.departments).length,5);
  const mobile=await get('/operations/mobile-records?metric=all&assignment=all&sort=name',worker);assert.equal(mobile.total,3);assert.deepEqual(mobile.records.map(r=>r.external_key),['A','B','C']);
  await get('/support/mobile-records',boss,403);await get('/operations/mobile-records?sort=invalid',admin,400);
  const unassigned=await get('/operations/mobile-records?assignment=unassigned',boss);assert.equal(unassigned.total,1);assert.equal(unassigned.records[0].external_key,'D');
  for(let i=0;i<25;i++)insert.run('operations','X'+i,'Search '+String(i).padStart(2,'0'),JSON.stringify({location:'UniqueLocation',priority:'High'}),'Open',employee.id,null);
  const result=await get('/operations/mobile-records?q=UniqueLocation&fieldValue=High&sort=name',boss);
  assert.equal(result.total,25);assert.equal(result.records.length,20);assert.equal(result.records[0].name,'Search 00');assert.equal(result.records[19].name,'Search 19');
  const second=await get('/operations/mobile-records?q=UniqueLocation&fieldValue=High&sort=name&page=2',boss);
  assert.equal(second.total,25);assert.deepEqual(second.records.map(r=>r.name),['Search 20','Search 21','Search 22','Search 23','Search 24']);
  assert.equal((await get('/operations/mobile-records?q=UniqueLocation&fieldValue=Low',boss)).total,0);
  const send=async(path,token,method,body,status=200)=>{const r=await fetch(base+path,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});assert.equal(r.status,status,path);return r.json()};
  const fixture={external_key:'MANAGE-1',name:'Managed fixture',location:'Kabul',description:'Fixture task',status:'Open'};
  await send('/operations/records',worker,'POST',fixture,403);
  const created=await send('/operations/records',boss,'POST',fixture,201),path='/operations/records/'+created.id;
  await send(path,boss,'PATCH',{version:1,name:'Edited fixture'},200);
  await send(path+'/assign',boss,'PATCH',{version:1,userId:employee.id},409);
  await send(path+'/assign',boss,'PATCH',{version:2,userId:employee.id},200);
  await send(path,worker,'PATCH',{version:3,name:'Forbidden'},403);
  await send(path+'/archive',worker,'POST',{version:3,reason:'Forbidden'},403);
  await send(path+'/archive',boss,'POST',{version:3,reason:''},400);
  await send(path+'/archive',boss,'POST',{version:3,reason:'Fixture completed'},200);
  await get(path,worker,404);
  await get('/operations/mobile-records?archive=archived',worker,403);
  const archived=await get('/operations/mobile-records?archive=archived&q=MANAGE-1',boss);assert.equal(archived.total,1);assert.ok(archived.records[0].archived_at);
  assert.equal((await get('/operations/mobile-records?q=MANAGE-1',boss)).total,0);
  await send(path+'/restore',boss,'POST',{version:4},200);
  assert.equal((await get(path,boss)).version,5);
  assert.equal((await get('/operations/mobile-records?q=MANAGE-1',boss)).total,1);
  await get('/mobile-dashboard',worker,403);await get('/support/dashboard',boss,403);await get('/operations/dashboard-records?metric=invalid',admin,400);
 }finally{if(server){server.closeAllConnections();await new Promise(r=>server.close(r))}db?.close();rmSync(dir,{recursive:true,force:true})}
});
