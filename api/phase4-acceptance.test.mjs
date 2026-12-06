import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {once} from 'node:events';
test('A05/A06: provisioning, concurrent account changes, assignment lifecycle and audit privacy',async t=>{
 const dir=mkdtempSync(join(tmpdir(),'fieldops-a056-'));
 const listener=createServer();listener.listen(0,'127.0.0.1');await once(listener,'listening');const port=listener.address().port;await new Promise(r=>listener.close(r));
 const real=process.env.FIELDOPS_REAL_PG_TEST_URL,env={...process.env,DB_PATH:join(dir,'test.sqlite'),PORT:String(port),NODE_ENV:'development',SEED_DEMO:'true',DEMO_PASSWORD:'DemoPass2026!'};
 delete env.FIELDOPS_REAL_PG_TEST_URL;
 if(real){
  const url=new URL(real);assert.ok(process.env.GITHUB_ACTIONS==='true'&&['127.0.0.1','localhost'].includes(url.hostname)&&url.pathname==='/fieldops_ci','Use isolated CI PostgreSQL only');
  env.DATABASE_URL=real;env.SEED_DEMO='false';
  const {Pool}=await import('pg');const bcrypt=(await import('bcryptjs')).default;const pool=new Pool({connectionString:real});
  try{assert.equal(Number((await pool.query('SELECT count(*) FROM users')).rows[0].count),0);await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4)',['A05 Admin','admin@demo.local',bcrypt.hashSync('DemoPass2026!',12),'admin'])}finally{await pool.end()}
 }else if(!String(env.DATABASE_URL||'').startsWith('pg-mem://'))delete env.DATABASE_URL;
 const child=spawn(process.execPath,['api/server.mjs'],{env,stdio:['ignore','ignore','pipe']});let logs='';child.stderr.on('data',v=>{logs=(logs+v).slice(-6000)});
 t.after(async()=>{if(child.exitCode===null){child.kill();await once(child,'exit')}rmSync(dir,{recursive:true,force:true})});
 const base='http://127.0.0.1:'+port+'/api';
 const request=async(path,token,method='GET',body)=>{const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()}};
 let ready=false;for(let n=0;n<150;n++){try{if((await request('/health')).status===200){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready,logs);
 const login=async(email,password,field)=>request('/login',null,'POST',{email,password,field});
 const root=await login('admin@demo.local','DemoPass2026!');assert.equal(root.status,200);const admin=root.data.token;
 const tmp='A05-Temporary-2026!',permanent='A05-Permanent-2026!';
 const provision=(token,name,role,module)=>request('/users',token,'POST',{name,email:name.toLowerCase().replaceAll(' ','-')+'@example.test',password:tmp,role,module});
 const activate=async(name,module)=>{const r=await login(name.toLowerCase().replaceAll(' ','-')+'@example.test',tmp,module);assert.equal(r.status,200);const token=r.data.token;assert.equal((await request('/'+(module||'support')+'/records',token)).status,403);assert.equal((await request('/change-password',token,'POST',{currentPassword:tmp,newPassword:permanent})).status,200);return token};
 const managerRow=await provision(admin,'A05 Manager','manager','support');assert.equal(managerRow.status,201);const manager=await activate('A05 Manager','support');
 const otherRow=await provision(admin,'A05 Other Manager','manager','operations');assert.equal(otherRow.status,201);const other=await activate('A05 Other Manager','operations');
 assert.equal((await provision(manager,'A05 Forbidden Manager','manager','support')).status,403);
 assert.equal((await provision(manager,'A05 Forbidden Employee','employee','operations')).status,403);
 assert.equal((await provision(manager,'A05 Forbidden Admin','admin',null)).status,403);
 const employeeRow=await provision(manager,'A05 Employee','employee','support');assert.equal(employeeRow.status,201);const employeeId=employeeRow.data.id,employee=await activate('A05 Employee','support');
 assert.equal(employeeRow.data.password,undefined);assert.equal(employeeRow.data.password_hash,undefined);
 assert.equal((await provision(manager,'A05 Employee','employee','support')).status,409);
 assert.equal((await login('a05-employee@example.test',permanent,'operations')).status,403);
 assert.equal((await request('/users/'+employeeId,manager,'PATCH',{active:false,account_version:2})).status,403);
 assert.equal((await request('/support/activity',other)).status,403);
 assert.equal((await request('/account-activity',manager)).status,403);
 const get=(route,token=admin)=>request(route,token);
 const impact=async id=>(await get('/users/'+id+'/impact')).data;
 const create=async(key,assigned=employeeId)=>{const r=await request('/support/records',manager,'POST',{external_key:key,name:'A05 case',channel:'Email',description:'Private customer text',assigned_to:assigned});assert.equal(r.status,201);return '/support/records/'+r.data.id};
 const active=await create('A05-ACTIVE'),archived=await create('A05-ARCHIVED'),free=await create('A05-RACE',null);
 const attachment=Buffer.from('%PDF-1.4\nphase6 fixture\n%%EOF').toString('base64');const uploaded=await request(active+'/attachments',employee,'POST',{name:'fixture.pdf',content:attachment});assert.equal(uploaded.status,200);const fileId=uploaded.data.file.id;assert.equal((await get(active+'/attachments/'+fileId,employee)).data.content,attachment);assert.equal((await get(active+'/attachments',other)).status,403);assert.equal((await request(active+'/attachments',employee,'POST',{name:'duplicate.pdf',content:attachment})).data.duplicate,true);const notice=await get('/me/notifications',employee);assert.equal(notice.status,200);assert.ok(notice.data.items.some(n=>n.kind==='assignment'&&n.external_key==='A05-ACTIVE'));assert.equal((await request('/me/notifications/read',employee,'POST',{keys:notice.data.items.map(n=>n.key)})).data.unread,0);assert.equal((await get('/me/notifications',employee)).data.unread,0);assert.equal((await get('/support/scan-lookup?code=A05-ACTIVE',employee)).data.matches.length,1);assert.equal((await get('/support/scan-lookup?code=A05-RACE',employee)).data.matches.length,0);
 const oldArchived=(await get(archived)).data;assert.equal((await request(archived+'/archive',manager,'POST',{version:oldArchived.version,reason:'Sensitive private archive reason'})).status,200);
 const before=(await get(active)).data;const changed=await request(active,employee,'PATCH',{version:before.version,status:'Investigating',field_note:'Confidential field note 123'});assert.equal(changed.status,200);
 const eventHistory=(await get(active+'/history',employee)).data;assert.ok(eventHistory.events.some(e=>e.actor==='You'));assert.ok(eventHistory.events.every(e=>e.actor_id===null&&e.actor_role===null));assert.doesNotMatch(JSON.stringify(eventHistory),/Confidential field note 123|A05 Manager|Private customer text/);
 const assignedPrivate=(await get(active,employee)).data;assert.equal(assignedPrivate.payload.field_note,'Confidential field note 123');assert.equal(assignedPrivate.privacyRestricted,undefined);
 const account=await impact(employeeId);assert.equal(account.activeAssignments,1);assert.equal(account.archivedAssignments,1);
 const secondSession=await login('a05-employee@example.test',permanent,'support');assert.equal(secondSession.status,200);
 const freeVersion=(await get(free)).data.version;
 const emulate=String(env.DATABASE_URL||'').startsWith('pg-mem://');
 const parallel=async(a,b)=>emulate?[await a(),await b()]:Promise.all([a(),b()]);
 const [disable,assignment]=await parallel(()=>request('/users/'+employeeId,admin,'PATCH',{active:false,account_version:account.user.account_version}),()=>request(free+'/assign',manager,'PATCH',{version:freeVersion,userId:employeeId}));
 assert.equal(disable.status,200);assert.ok([200,404,409].includes(assignment.status),JSON.stringify(assignment));
 assert.equal((await get(active)).data.assigned_to,null);assert.equal((await get(free)).data.assigned_to,null);
 assert.equal(String((await get(archived)).data.assigned_to),String(employeeId));
 for(const token of [employee,secondSession.data.token]){assert.equal((await get('/me',token)).status,401);assert.equal((await get(active+'/history',token)).status,401)}
 assert.equal((await request(active,employee,'PATCH',{version:changed.data.version,status:'Resolved'})).status,401);
 assert.equal((await login('a05-employee@example.test',permanent,'support')).status,401);
 assert.ok((await get('/support/summary',manager)).data.unassigned>=2);
 const restored=await request(archived+'/restore',manager,'POST',{version:(await get(archived)).data.version});assert.equal(restored.status,200);assert.equal((await get(archived)).data.assigned_to,null);
 const reactivated=await request('/users/'+employeeId,admin,'PATCH',{active:true,account_version:(await impact(employeeId)).user.account_version});assert.equal(reactivated.status,200);
 const reLogin=await login('a05-employee@example.test',permanent,'support');assert.equal(reLogin.status,200);assert.equal((await get(active+'/history',reLogin.data.token)).status,403);const restricted=await get(active,reLogin.data.token);assert.equal(restricted.status,200);assert.equal(restricted.data.name,restricted.data.external_key);assert.equal(restricted.data.privacyRestricted,true);assert.deepEqual(restricted.data.allowed_statuses,[]);assert.equal(restricted.data.payload.field_note,undefined);assert.equal(restricted.data.payload.description,undefined);assert.equal(restricted.data.payload.contact,undefined);const hiddenSearch=await get('/support/mobile-records?q='+encodeURIComponent('Private customer text'),reLogin.data.token);assert.equal(hiddenSearch.status,200);assert.equal(hiddenSearch.data.total,0);assert.equal((await get(active+'/attachments/'+fileId,reLogin.data.token)).status,404);assert.equal((await get('/support/scan-lookup?code=A05-ACTIVE',reLogin.data.token)).data.matches.length,0);assert.equal((await request(active+'/attachments/'+fileId,manager,'DELETE')).status,200);
 // Two changes with the same version: exactly one can commit.
 const version=(await impact(employeeId)).user.account_version;
 const results=await parallel(()=>request('/users/'+employeeId,admin,'PATCH',{role:'employee',module:'operations',account_version:version}),()=>request('/users/'+employeeId,admin,'PATCH',{password:'A05-Reset-2026!',account_version:version}));
 assert.deepEqual(results.map(r=>r.status).sort(),[200,409]);assert.equal((await get('/me',reLogin.data.token)).status,401);
 // Concurrent administrators cannot remove each other and leave no active administrator.
 const peerRow=await provision(admin,'A05 Peer','admin',null);assert.equal(peerRow.status,201);const peer=await activate('A05 Peer',null);
 const rootId=root.data.user.id;
 assert.equal((await request('/users/'+rootId,admin,'PATCH',{active:false,account_version:(await impact(rootId)).user.account_version})).status,400);
 const rootV=(await impact(rootId)).user.account_version,peerV=(await impact(peerRow.data.id)).user.account_version;
 const adminRace=await parallel(()=>request('/users/'+peerRow.data.id,admin,'PATCH',{active:false,account_version:peerV}),()=>request('/users/'+rootId,peer,'PATCH',{active:false,account_version:rootV}));
 assert.deepEqual(adminRace.map(r=>r.status).sort(),[200,401]);
 const survivor=adminRace[0].status===200?admin:peer;
 assert.equal((await get('/users/directory?module=accounts&status=active',survivor)).data.total,1);
 // Audit history survives deactivation, contains no raw secrets, and cannot be changed over HTTP.
 const audit=await get('/support/activity?kind=status',survivor);assert.equal(audit.status,200);assert.ok(audit.data.events.some(e=>e.actor==='A05 Employee'&&e.actor_role==='employee'&&e.actor_snapshot));
 assert.doesNotMatch(JSON.stringify(audit),/Confidential field note 123|A05-Temporary-2026!/);
 const accountEvents=await get('/support/activity?kind=account',survivor);assert.ok(accountEvents.data.events.some(e=>e.action==='account deactivated'&&e.meta.releasedAssignments>=1));
 const archiveEvents=await get('/support/activity?kind=archive',survivor);assert.doesNotMatch(JSON.stringify(archiveEvents),/Sensitive private archive reason/);
 const actorEvents=await get('/support/activity?actor='+employeeId,survivor);assert.ok(actorEvents.data.events.length>0);assert.ok(actorEvents.data.events.every(e=>String(e.actor_id)===String(employeeId)));
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kabul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const date=await get('/support/activity?from='+today+'&to='+today,survivor);assert.equal(date.status,200);assert.ok(date.data.total>0);
 // Deliberately exceed a full page independent of race outcome or seeded fixtures.
 for(let i=0;i<8;i++)await create('A05-PAGE-'+i,null);
 const page1=await get('/support/activity',survivor);assert.ok(page1.data.total>20);const page2=await get('/support/activity?page=2',survivor);assert.ok(!page1.data.events.some(e=>page2.data.events.some(x=>x.id===e.id)));
 const eventId=page1.data.events[0].id;
 for(const method of ['PATCH','DELETE']){const r=await fetch(base+'/support/activity/'+eventId,{method,headers:{Authorization:'Bearer '+survivor}});assert.ok([403,404,405].includes(r.status))}
 assert.deepEqual((await get('/support/activity',survivor)).data.events,page1.data.events);
 assert.equal((await get('/support/records/not-an-id',survivor)).status,404);
 assert.equal((await request(free+'/assign',manager,'PATCH',{version:(await get(free,survivor)).data.version,userId:'invalid'})).status,400);
});
