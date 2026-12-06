import {parseCSV} from './importer.mjs';
import {once} from 'node:events';
import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'fieldops-test-'));const port=44100+Math.floor(Math.random()*1000);
const env={...process.env,DB_PATH:join(dir,'db.sqlite'),PORT:String(port),NODE_ENV:'development',SEED_DEMO:'true',DEMO_PASSWORD:'DemoPass2026!'};
if(!String(env.DATABASE_URL||'').startsWith('pg-mem://'))delete env.DATABASE_URL;
const child=spawn(process.execPath,['api/server.mjs'],{cwd:process.cwd(),env,stdio:['ignore','pipe','pipe']});
let startupLog='';for(const stream of [child.stdout,child.stderr])stream.on('data',chunk=>{startupLog=(startupLog+String(chunk)).slice(-8000)});
let startupError='';child.on('error',e=>{startupError=e.message});
async function api(path,token,method='GET',body){if(method==='PATCH'&&/^\/users\/\d+$/.test(path)&&body&&!Object.hasOwn(body,'account_version')){const current=await api(path+'/impact',token);if(current.status===200)body={...body,account_version:current.data.user.account_version}}if(method==='PATCH'&&/\/records\/\d+(\/assign)?$/.test(path)&&body&&!Object.hasOwn(body,'version')){const current=await api(path.replace(/\/assign$/,''),token);if(current.status===200)body={...body,version:current.data.version}}const r=await fetch(`http://127.0.0.1:${port}/api${path}`,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()}}
async function importCsv(module,token,csv){const preview=await api('/'+module+'/import/preview',token,'POST',{csv});if(preview.status!==200)return preview;return api('/'+module+'/import',token,'POST',{csv,previewToken:preview.data.previewToken,jobId:preview.data.jobId})}
async function login(email,field){const r=await api('/login',null,'POST',{email,password:'DemoPass2026!',field});assert.equal(r.status,200);return r.data.token}
test('role isolation, assignment, ingestion and account shutdown',async t=>{
 t.after(async()=>{
  // Wait for the child to exit and release SQLite handles before removing its fixture.
  if(child.pid&&child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill();await exited}
  rmSync(dir,{recursive:true,force:true,maxRetries:10,retryDelay:150});
 });
 let ready=false;const deadline=Date.now()+30000;while(Date.now()<deadline&&child.exitCode===null&&!startupError){try{const r=await api('/health');if(r.status===200){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready,'API failed to start (exit='+child.exitCode+'): '+startupError+'\n'+startupLog);
 const admin=await login('admin@demo.local'),logistics=await login('logistics@demo.local','logistics');
 assert.equal((await api('/admin/release-readiness')).status,401);
 assert.equal((await api('/admin/release-readiness',logistics)).status,403);
 assert.equal((await api('/admin/maintenance')).status,401);
 assert.equal((await api('/admin/maintenance',logistics)).status,403);
 const maintenance=await api('/admin/maintenance',admin);assert.equal(maintenance.status,200);assert.equal(maintenance.data.integrityOk,true);assert.equal(maintenance.data.automaticCleanup,false);assert.equal(maintenance.data.obsoleteOnboarding,0);assert.ok(!JSON.stringify(maintenance.data).includes(admin));
 const release=await api('/admin/release-readiness',admin);assert.equal(release.status,200);assert.equal(release.data.releaseApproved,false);assert.equal(release.data.technicalReady,false);assert.equal(release.data.stage,'planning');assert.ok(release.data.checks.some(c=>c.key==='pilot_closed'&&c.status==='blocked'));assert.ok(release.data.checks.some(c=>c.key==='referential_integrity'&&c.status==='pass'));assert.ok(!JSON.stringify(release.data).includes(admin));assert.ok(!JSON.stringify(release.data).includes('admin@demo.local'));
 assert.equal((await api('/admin/data-governance')).status,401);
 assert.equal((await api('/admin/data-governance',logistics)).status,403);
 const governance=await api('/admin/data-governance',admin);assert.equal(governance.status,200);assert.equal(governance.data.retention.automaticDeletion,false);assert.equal(governance.data.mfaEnforced,false);
 // No private names, contact details, descriptions or field notes on another employee's record, including search totals.
 const privateKey='PRIVACY-FIXTURE-001',privateName='PrivacySecretCustomer001',privateText='PrivacySecretDescription001';
 const privateCreated=await api('/support/records',admin,'POST',{external_key:privateKey,name:privateName,contact:'private@example.test',channel:'Phone',description:privateText,priority:'High',field_note:'Private field note'});
 assert.equal(privateCreated.status,201);
 const privateEmployee=await login('support@demo.local','support'),privateRoute='/support/records/'+privateCreated.data.id;
 const privateDetail=await api(privateRoute,privateEmployee);assert.equal(privateDetail.status,200);assert.equal(privateDetail.data.name,privateKey);assert.equal(privateDetail.data.privacyRestricted,true);assert.deepEqual(privateDetail.data.allowed_statuses,[]);assert.deepEqual(privateDetail.data.payload,{channel:'Phone',priority:'High'});assert.equal(privateDetail.data.historyRestricted,true);
 for(const route of ['/support/records?q='+privateName,'/support/mobile-records?q='+privateName,'/support/mobile-records?q='+privateText]){const result=await api(route,privateEmployee);assert.equal(result.status,200);assert.equal(result.data.total,0)}
 for(const route of ['/support/records?q='+privateKey,'/support/mobile-records?q='+privateKey]){const result=await api(route,privateEmployee);assert.equal(result.status,200);assert.equal(result.data.total,1);assert.doesNotMatch(JSON.stringify(result.data),/PrivacySecretCustomer001|PrivacySecretDescription001|private@example.test|Private field note/)}
 assert.equal((await api(privateRoute,admin)).data.payload.contact,'private@example.test');
 assert.equal((await api(privateRoute+'/history',privateEmployee)).status,403);
 assert.equal((await api(privateRoute,privateEmployee,'PATCH',{version:1,status:'Investigating'})).status,403);
 const org=await api('/organization',admin);assert.equal(org.status,200);assert.equal(org.data.config.stage,'planning');assert.equal(org.data.departments.length,5);
 const ownOrg=await api('/organization',logistics);assert.equal(ownOrg.status,200);assert.deepEqual(ownOrg.data.departments,[]);
 assert.equal((await api('/organization',logistics,'PATCH',{name:'Fixture',departments:['logistics'],stage:'planning',version:1})).status,403);
 const savedOrg=await api('/organization',admin,'PATCH',{name:'Pilot fixture',departments:['logistics'],stage:'planning',version:1});assert.equal(savedOrg.status,200);assert.equal(savedOrg.data.config.version,2);
 assert.equal((await api('/organization',admin,'PATCH',{name:'Pilot fixture',departments:['logistics'],stage:'pilot',version:2})).status,409);
 assert.equal((await api('/organization',admin,'PATCH',{name:'Conflict',departments:[],stage:'planning',version:1})).status,409);
 assert.equal((await api('/me/onboarding',logistics,'PATCH',{key:'organization',completed:true})).status,400);
 assert.equal((await api('/me/onboarding',logistics,'PATCH',{key:'account_security',completed:true})).data.onboarding.completed.includes('account_security'),true);
 const feedback=await api('/pilot/feedback',logistics,'POST',{category:'workflow',message:'Fixture feedback about the workflow'});assert.equal(feedback.status,200);
 const feedbackAdmin=await api('/pilot/feedback',admin);assert.ok(feedbackAdmin.data.items.some(f=>f.id===feedback.data.id));
 const supportToken=await login('support@demo.local','support');assert.equal((await api('/pilot/feedback',supportToken)).data.total,0);
 assert.equal((await api('/pilot/feedback/'+feedback.data.id,logistics,'PATCH',{status:'resolved',version:1})).status,403);
 assert.equal((await api('/pilot/feedback/'+feedback.data.id,admin,'PATCH',{status:'reviewing',version:1})).status,200);
 assert.equal((await api('/pilot/feedback/'+feedback.data.id,admin,'PATCH',{status:'resolved',version:1})).status,409);
 assert.equal((await api('/pilot/feedback',logistics)).data.items[0].status,'reviewing');

 assert.equal((await api('/live')).status,200);
 assert.equal((await api('/admin/diagnostics')).status,401);
 assert.equal((await api('/admin/diagnostics',logistics)).status,403);
 const diagnostics=await api('/admin/diagnostics',admin);assert.equal(diagnostics.status,200);assert.equal(diagnostics.data.database.ready,true);assert.ok(diagnostics.data.requests.total>=4);assert.equal(diagnostics.data.draining,false);assert.ok(!JSON.stringify(diagnostics.data).includes(admin));assert.ok(!JSON.stringify(diagnostics.data).includes('admin@demo.local'));
 const publicHealth=await fetch('http://127.0.0.1:'+port+'/api/health',{headers:{'X-Request-ID':'untrusted-reference'}});assert.equal(publicHealth.status,200);assert.match(publicHealth.headers.get('X-Request-ID'),/^[a-f0-9-]{36}$/);assert.equal(publicHealth.headers.get('cache-control'),'no-store');await publicHealth.json();

 const boundary='a'.repeat(72),boundaryEmail='password-boundary@example.test';
 assert.equal((await api('/users',admin,'POST',{name:'Boundary fixture',email:boundaryEmail,password:boundary,role:'employee',module:'operations'})).status,201);
 assert.equal((await api('/login',null,'POST',{email:boundaryEmail,password:boundary+'b'})).status,401);
 const boundaryLogin=await api('/login',null,'POST',{email:boundaryEmail,password:boundary});assert.equal(boundaryLogin.status,200);
 assert.equal((await api('/change-password',boundaryLogin.data.token,'POST',{currentPassword:boundary+'b',newPassword:'NewBoundary2026!'})).status,400);
 assert.equal((await api('/change-password',boundaryLogin.data.token,'POST',{currentPassword:boundary,newPassword:'NewBoundary2026!'})).status,200);
 assert.equal((await api('/logout',boundaryLogin.data.token,'POST')).status,200);
 assert.equal((await api('/me',boundaryLogin.data.token)).status,401);

 assert.equal((await api('/operations/records',logistics)).status,403);
 assert.equal((await api('/logistics/records',logistics)).status,200);
 assert.equal((await api('/login',null,'POST',{email:'logistics@demo.local',password:'DemoPass2026!',field:'support'})).status,403);
 assert.equal((await api('/overview',logistics)).status,403);
 const overview=await api('/overview',admin);assert.equal(overview.status,200);assert.equal(Object.keys(overview.data).length,5);
 assert.equal((await api('/logistics/records?assignment=invalid',admin)).status,400);
 const csv='external_key,name,origin,destination,status\nSHIP-1,New dispatch,Kabul,Herat,Pending\nSHIP-1,Updated dispatch,Kabul,Mazar,In transit\nSHIP-2,Bad row,Kabul,Kandahar,Not valid\n';
 const preview=await api('/logistics/import/preview',admin,'POST',{csv});assert.equal(preview.status,200);assert.deepEqual(preview.data.counts,{inserted:1,updated:0,unchanged:0,rejected:1,superseded:1});assert.equal((await api('/logistics/records?q=SHIP-1',admin)).data.total,0);
 assert.equal((await api('/logistics/import',admin,'POST',{csv})).status,428);
 assert.equal((await api('/logistics/import/preview',logistics,'POST',{csv})).status,403);
 assert.equal((await api('/operations/import/preview',logistics,'POST',{csv})).status,403);
 const stalePreview=await api('/logistics/import/preview',admin,'POST',{csv});assert.equal(stalePreview.status,200);
 const confirmBody={csv,previewToken:preview.data.previewToken,jobId:preview.data.jobId,sourceName:'shipments.csv'};
 const imported=await api('/logistics/import',admin,'POST',confirmBody);assert.equal(imported.status,200);assert.deepEqual([imported.data.inserted,imported.data.updated,imported.data.rejected],[1,0,1]);
 const replay=await api('/logistics/import',admin,'POST',confirmBody);assert.equal(replay.status,200);assert.equal(replay.data.id,imported.data.id);assert.equal(replay.data.replayed,true);assert.deepEqual(replay.data.rows,imported.data.rows);
 assert.equal((await api('/logistics/import',admin,'POST',{csv,previewToken:stalePreview.data.previewToken,jobId:stalePreview.data.jobId})).status,409);
 assert.equal((await api('/logistics/import',admin,'POST',{...confirmBody,csv:csv+'\n'})).status,409);
 const history=await api('/logistics/import/history',admin);assert.equal(history.status,200);assert.equal(history.data.total,1);assert.equal(history.data.jobs[0].source_name,'shipments.csv');assert.equal(history.data.jobs[0].superseded,1);assert.ok(history.data.jobs[0].actor);
 const savedReport=await api('/logistics/import/history/'+imported.data.id,admin);assert.deepEqual(savedReport.data.rows,imported.data.rows);assert.equal(savedReport.data.jobId,undefined);
 assert.equal((await api('/logistics/import/history',logistics)).status,403);assert.equal((await api('/operations/import/history/'+imported.data.id,admin)).status,404);
 const reportResponse=await fetch('http://127.0.0.1:'+port+'/api/logistics/import/history/'+imported.data.id+'/report',{headers:{Authorization:'Bearer '+admin}});assert.equal(reportResponse.status,200);assert.match(await reportResponse.text(),/full_row_report/);
 const repeat=await importCsv('logistics',admin,csv);assert.equal(repeat.status,200);assert.equal(repeat.data.unchanged,1);assert.equal(repeat.data.inserted+repeat.data.updated,0);assert.notEqual(repeat.data.id,imported.data.id);assert.equal((await api('/logistics/import/history',admin)).data.total,2);
 const records=await api('/logistics/records?q=SHIP-1',logistics);assert.equal(records.data.total,1);assert.equal(records.data.records[0].name,'Updated dispatch');
 const id=records.data.records[0].id;
 assert.equal((await api(`/logistics/records/${id}`,logistics,'PATCH',{status:'Delivered'})).status,403);
 const user=(await api('/users',admin)).data.find(x=>x.email==='logistics@demo.local');
 assert.equal((await api(`/logistics/records/${id}/assign`,admin,'PATCH',{userId:user.id})).status,200);
 const mine=await api('/logistics/records?assignment=mine',logistics);assert.equal(mine.data.total,1);assert.equal(mine.data.records[0].id,id);
 assert.equal((await api('/logistics/summary',logistics)).data.myAssignments,1);
 assert.equal((await api('/logistics/summary',logistics)).data.lastImport,null);
 assert.equal((await api(`/logistics/records/${id}`,logistics)).status,200);
 assert.equal((await api(`/operations/records/${id}`,logistics)).status,403);
 assert.equal((await api('/logistics/records?assignment=unassigned',admin)).data.records.some(r=>r.id===id),false);
 assert.equal((await api(`/logistics/records/${id}`,logistics,'PATCH',{status:'Delivered'})).status,200);
 assert.equal((await api(`/logistics/records/${id}`,logistics,'PATCH',{name:'Unauthorized rename',status:'Delivered'})).status,403);
 // Phase 2A: reject backwards employee changes, require a recovery reason,
 // and reject assigning a manager rather than an active employee.
 assert.equal((await api(`/logistics/records/${id}`,logistics,'PATCH',{status:'Pending'})).status,400);
 assert.equal((await api(`/logistics/records/${id}`,admin,'PATCH',{status:'In transit'})).status,400);
 assert.equal((await api(`/logistics/records/${id}`,admin,'PATCH',{status:'In transit',reason:'Correction verified'})).status,200);
 const manager=await api('/users',admin,'POST',{name:'Logistics manager',email:'manager@example.test',password:'TemporaryPass2026!',role:'manager',module:'logistics'});
 assert.equal(manager.status,201);
 assert.equal((await api(`/logistics/records/${id}/assign`,admin,'PATCH',{userId:manager.data.id})).status,404);
 const opsRecord=(await api('/operations/records',admin)).data.records[0];
 const opsUser=(await api('/users',admin)).data.find(x=>x.email==='operations@demo.local');
 assert.equal((await api(`/operations/records/${opsRecord.id}/assign`,admin,'PATCH',{userId:opsUser.id})).status,200);
 const opsEmployee=await login('operations@demo.local','operations');
 assert.equal((await api(`/operations/records/${opsRecord.id}`,opsEmployee,'PATCH',{status:'Completed'})).status,400);
 assert.equal((await api(`/operations/records/${opsRecord.id}`,opsEmployee,'PATCH',{status:'Assigned'})).status,200);
 const impact=await api('/users/'+user.id+'/impact',admin);assert.equal(impact.data.activeAssignments,1);
 const disabled=await api('/users/'+user.id,admin,'PATCH',{active:false});assert.equal(disabled.status,200);assert.equal(disabled.data.releasedAssignments,1);assert.equal((await api(`/logistics/records/${id}`,admin)).data.assigned_to,null);assert.equal((await api('/logistics/summary',admin)).data.unassigned>=1,true);
 assert.equal((await api('/logistics/records',logistics)).status,401);
 const missing=await api('/logistics/records',admin,'POST',{external_key:'P2-MISSING',name:'Incomplete'});assert.equal(missing.status,400);
 const asset={external_key:'P2-A1',name:'Test asset',serial:' P2-SERIAL ',location:'Kabul'};
 const assetCreated=await api('/inventory/records',admin,'POST',asset);assert.equal(assetCreated.status,201);
 assert.equal((await api('/inventory/records',admin,'POST',{...asset,external_key:'P2-A2',serial:'p2-serial'})).status,409);
 assert.equal((await api('/inventory/records',admin,'POST',{...asset,serial:'P2-OTHER'})).status,409);
 const second=await api('/inventory/records',admin,'POST',{...asset,external_key:'P2-A3',serial:'P2-SECOND'});assert.equal(second.status,201);
 assert.equal((await api(`/inventory/records/${second.data.id}`,admin,'PATCH',{serial:'p2-serial'})).status,409);
 assert.equal((await api(`/inventory/records/${second.data.id}`,admin,'PATCH',{external_key:'CHANGED'})).status,400);
 assert.equal((await importCsv('inventory',admin,'external_key,name,serial,location\nP2-A4,Imported,p2-serial,Kabul\nP2-A5,New,P2-THIRD,Kabul')).data.rejected,1);
 const route=`/inventory/records/${assetCreated.data.id}`;
 const before=(await api(route,admin)).data;
 assert.equal((await api(route,admin,'PATCH',{version:null,name:'Missing version'})).status,428);
 const saved=await api(route,admin,'PATCH',{version:before.version,name:'Revised asset'});assert.equal(saved.status,200);
 const stale=await api(route,admin,'PATCH',{version:before.version,name:'Stale edit'});assert.equal(stale.status,409);assert.equal(stale.data.latest.name,'Revised asset');
 const inventoryEmployee=await login('inventory@demo.local','inventory');
 assert.equal((await api(route+'/archive',inventoryEmployee,'POST',{version:saved.data.version})).status,403);
 assert.equal((await api(route+'/archive',admin,'POST',{version:before.version})).status,409);
 assert.equal((await api(route+'/archive',admin,'POST',{version:saved.data.version})).status,400);
 const archived=await api(route+'/archive',admin,'POST',{version:saved.data.version,reason:'Acceptance test archive'});assert.equal(archived.status,200);
 assert.equal((await api('/inventory/records?q=P2-A1',admin)).data.total,0);
 assert.equal((await api('/inventory/records?q=P2-A1&archive=archived',admin)).data.total,1);
 assert.equal((await api('/inventory/records?archive=archived',inventoryEmployee)).status,403);
 assert.equal((await api(route,inventoryEmployee)).status,404);
 assert.equal((await api(route,admin,'PATCH',{version:archived.data.version,name:'Blocked'})).status,409);
 const blockedPreview=await api('/inventory/import/preview',admin,'POST',{csv:'external_key,name,serial,location\nP2-A1,Overwrite,P2-SERIAL,Kabul'});assert.equal(blockedPreview.data.counts.rejected,1);
 const restored=await api(route+'/restore',admin,'POST',{version:archived.data.version});assert.equal(restored.status,200);
 assert.equal((await api('/inventory/records?q=P2-A1',admin)).data.total,1);
 assert.equal((await api(route,admin)).data.name,'Revised asset');
 // Phase 2E: isolated fixtures in every workspace. No hosted user records are modified.
 const fixtures=[
  ['operations',{location:'Test location',description:'Test task'},'Assigned','Completed'],
  ['logistics',{origin:'A',destination:'B'},'In transit','Delivered'],
  ['recruitment',{position:'Test position',contact:'sample@example.test'},'Screening','Hired'],
  ['inventory',{serial:'P2E-SERIAL',location:'Test location'},'Assigned','Retired'],
  ['support',{channel:'Email',description:'Test case'},'Investigating','Closed']
 ];
 for(const [module,fields,next,illegal] of fixtures){
  const managerEmail='phase2-'+module+'@example.test',employeeEmail='phase2-employee-'+module+'@example.test',temp='TemporaryPass2026!',permanent='ChangedPassword2026!';
  const mgr=await api('/users',admin,'POST',{name:'Test Manager',email:managerEmail,password:temp,role:'manager',module});assert.equal(mgr.status,201,module);
  const emp=await api('/users',admin,'POST',{name:'Test Employee',email:employeeEmail,password:temp,role:'employee',module});assert.equal(emp.status,201,module);
  async function activate(email){const logged=await api('/login',null,'POST',{email,password:temp,field:module});assert.equal(logged.status,200);const token=logged.data.token;assert.equal((await api('/change-password',token,'POST',{currentPassword:temp,newPassword:permanent})).status,200);return token}
  const managerToken=await activate(managerEmail),employeeToken=await activate(employeeEmail);
  const key='P2E-'+module;
  const empty=await api('/'+module+'/records?q='+key,managerToken);assert.equal(empty.data.total,0);
  const result=await api('/'+module+'/records',managerToken,'POST',{external_key:key,name:'Phase 2 acceptance',...fields,assigned_to:emp.data.id});assert.equal(result.status,201,module);
  const route='/'+module+'/records/'+result.data.id;
  const mine=await api('/'+module+'/records?assignment=mine&q='+key,employeeToken);assert.equal(mine.data.total,1,module);
  const version=mine.data.records[0].version;
  assert.equal((await api(route,employeeToken,'PATCH',{version,status:illegal})).status,400,module);
  const updated=await api(route,employeeToken,'PATCH',{version,status:next,field_note:'Mobile acceptance note'});assert.equal(updated.status,200,module);
  const reviewed=await api(route,managerToken);assert.equal(reviewed.data.status,next);assert.equal(reviewed.data.payload.field_note,'Mobile acceptance note');assert.ok(reviewed.data.history.some(e=>e.action==='assigned'));assert.ok(reviewed.data.history.some(e=>e.action==='field note updated'));
  const activity=await api('/'+module+'/activity?kind=status&record='+result.data.id,managerToken);assert.equal(activity.status,200);assert.equal(activity.data.total,1);assert.ok(activity.data.events[0].changes.some(c=>c.field==='Status'&&c.after===next));assert.equal(activity.data.events[0].actor,'Test Employee');
  const employeeHistory=await api(route+'/history',employeeToken);assert.equal(employeeHistory.status,200);assert.ok(employeeHistory.data.events.every(e=>e.actor==='You'||e.actor==='Staff member'));assert.ok(employeeHistory.data.events.every(e=>e.actor_id===null));assert.ok(!JSON.stringify(employeeHistory.data).includes('Mobile acceptance note'));assert.equal((await api('/'+module+'/activity',employeeToken)).status,403);
  assert.equal((await api(route,managerToken,'PATCH',{version,name:'Stale edit'})).status,409);
  const other=module==='operations'?'logistics':'operations';assert.equal((await api('/'+other+'/records',managerToken)).status,403);assert.equal((await api('/'+other+'/records',employeeToken)).status,403);
  const scopedDirectory=await api('/users/directory?module='+module,managerToken);assert.equal(scopedDirectory.status,200);assert.ok(scopedDirectory.data.members.every(u=>u.module===module));assert.equal((await api('/users/directory?module='+other,managerToken)).status,403);assert.equal((await api('/users/directory?module=all',managerToken)).status,403);
  assert.equal((await api('/users/'+emp.data.id+'/impact',managerToken)).status,403);
  assert.equal((await api('/users',managerToken,'POST',{name:'Forbidden',email:'forbidden-'+module+'@example.test',password:temp,role:'manager',module})).status,403);
  assert.equal((await api('/users',managerToken,'POST',{name:'Forbidden',email:'other-'+module+'@example.test',password:temp,role:'employee',module:other})).status,403);
  assert.equal((await api('/users/'+emp.data.id,managerToken,'PATCH',{active:false,account_version:1})).status,403);
  const managerExport=await api('/'+module+'/export/preview?q='+key+'&assignment=assigned',managerToken);assert.equal(managerExport.status,200);assert.equal(managerExport.data.total,1);assert.equal((await api('/'+other+'/export/preview',managerToken)).status,403);
  const unassigned=await api(route+'/assign',managerToken,'PATCH',{version:updated.data.version,userId:null});assert.equal(unassigned.status,200);
  assert.equal((await api(route+'/history',employeeToken)).status,403);const noHistory=await api(route,employeeToken);assert.equal(noHistory.data.historyRestricted,true);assert.deepEqual(noHistory.data.history,[]);assert.equal((await api('/'+other+'/activity',managerToken)).status,403);
  assert.equal((await api(route,employeeToken,'PATCH',{version:updated.data.version,field_note:'Unauthorized'})).status,403);
  const archived=await api(route+'/archive',managerToken,'POST',{version:unassigned.data.version,reason:'Acceptance complete'});assert.equal(archived.status,200);
  assert.equal((await api('/'+module+'/records?q='+key,managerToken)).data.total,0);
  assert.equal((await api(route+'/restore',managerToken,'POST',{version:archived.data.version})).status,200);
 }
 // Long lists: page boundaries and status/search filters use the server.
 for(let n=0;n<21;n++)assert.equal((await api('/support/records',admin,'POST',{external_key:'PAGE-'+n,name:'Pagination fixture',channel:'Email',description:'Test'})).status,201);
 const page1=await api('/support/records?q=PAGE-&status=Open&page=1',admin),page2=await api('/support/records?q=PAGE-&status=Open&page=2',admin);
 assert.equal(page1.data.total,21);assert.equal(page1.data.records.length,20);assert.equal(page2.data.records.length,1);assert.ok(!page1.data.records.some(r=>r.id===page2.data.records[0].id));
 // Phase 3C: filtered exports use the same scope and filters as record lists.
 const exportQuery='q=PAGE-&status=Open&archive=active&assignment=unassigned&format=import&bom=0';
 const beforeExports=await api('/support/export/history',admin);assert.equal(beforeExports.data.total,0);
 const exportPreview=await api('/support/export/preview?'+exportQuery,admin);assert.equal(exportPreview.status,200);assert.equal(exportPreview.data.total,21);assert.equal(exportPreview.data.sample.length,10);assert.ok(!exportPreview.data.fields.includes('version'));
 assert.equal((await api('/support/export/history',admin)).data.total,0);
 const fetchCsv=async(path,token)=>fetch('http://127.0.0.1:'+port+'/api'+path,{headers:{Authorization:'Bearer '+token}});
 const exported=await fetchCsv('/support/export?'+exportQuery,admin);assert.equal(exported.status,200);assert.equal(exported.headers.get('x-export-count'),'21');
 const csvOutput=parseCSV(await exported.text());assert.equal(csvOutput.rows.length,21);assert.deepEqual(csvOutput.headers,exportPreview.data.fields);
 const allActivity=await api('/support/activity',admin);assert.equal(allActivity.status,200);assert.ok(allActivity.data.total>20);assert.equal(allActivity.data.events.length,20);const secondActivity=await api('/support/activity?page=2',admin);assert.ok(!allActivity.data.events.some(e=>secondActivity.data.events.some(b=>b.id===e.id)));assert.equal((await api('/support/activity?from=2026-02-30',admin)).status,400);assert.equal((await api('/support/activity?kind=invalid',admin)).status,400);assert.equal((await api('/support/activity?kind=export',admin)).data.total,1);assert.equal((await api('/account-activity',admin)).status,200);
 const exportedHistory=await api('/support/export/history',admin);assert.equal(exportedHistory.data.total,1);assert.equal(exportedHistory.data.events[0].count,21);assert.equal(exportedHistory.data.events[0].searchApplied,true);
 assert.equal((await api('/support/export/preview?archive=invalid',admin)).status,400);
 assert.equal((await api('/support/export/preview?format=invalid',admin)).status,400);
 assert.equal((await api('/support/export/preview?status=Delivered',admin)).status,400);
 const activeEmployee=await login('support@demo.local','support');
 assert.equal((await api('/support/export/preview',activeEmployee)).status,403);assert.equal((await fetchCsv('/support/export',activeEmployee)).status,403);assert.equal((await api('/support/export/history',activeEmployee)).status,403);
 assert.equal((await api('/logistics/export/preview',logistics)).status,401);
 const dangerous=await api('/support/records',admin,'POST',{external_key:'EXPORT-SAFE',name:'=1+1',channel:'Email',description:'سلام، "کابل"'});assert.equal(dangerous.status,201);
 const formulaExport=await fetchCsv('/support/export?q=EXPORT-SAFE&format=report',admin);assert.equal(formulaExport.status,200);
 const formulaParsed=parseCSV(await formulaExport.text());assert.equal(formulaParsed.rows[0].values[formulaParsed.headers.indexOf('name')],"'=1+1");assert.equal(formulaParsed.rows[0].values[formulaParsed.headers.indexOf('description')],'سلام، "کابل"');
 assert.ok(formulaParsed.headers.includes('version'));assert.ok(formulaParsed.headers.includes('assigned_employee'));
 const archiveResult=await api('/support/records/'+dangerous.data.id+'/archive',admin,'POST',{version:1,reason:'Export test'});assert.equal(archiveResult.status,200);
 assert.equal((await api('/support/export/preview?q=EXPORT-SAFE',admin)).data.total,0);
 assert.equal((await api('/support/export/preview?q=EXPORT-SAFE&archive=archived',admin)).data.total,1);
 assert.equal((await api('/support/export/preview?q=EXPORT-SAFE&archive=all',admin)).data.total,1);
 const emptyExport=await fetchCsv('/support/export?q=NO-MATCH-FIXTURE&format=import',admin);assert.equal(emptyExport.status,200);assert.equal(parseCSV(await emptyExport.text()).rows.length,0);
 const created=await api('/users',admin,'POST',{name:'New Operations Employee',email:'new-ops@example.test',password:'TemporaryPass2026!',role:'employee',module:'operations'});
 assert.equal(created.status,201);assert.equal(created.data.must_change_password,true);assert.ok(created.data.created_at);assert.equal(created.data.password,undefined);assert.equal(created.data.password_hash,undefined);
 const first=await api('/login',null,'POST',{email:'new-ops@example.test',password:'TemporaryPass2026!',field:'operations'});
 const provisional=first.data.token;
 assert.equal((await api('/operations/records',provisional)).status,403);
 assert.equal((await api('/me',provisional)).data.user.must_change_password,true);
 assert.equal((await api('/me/locale',provisional,'PATCH',{locale:'fa'})).data.user.locale,'fa');
 assert.equal((await api('/change-password',provisional,'POST',{currentPassword:'wrong',newPassword:'MyNewPassword2026!'})).status,400);
 const changed=await api('/change-password',provisional,'POST',{currentPassword:'TemporaryPass2026!',newPassword:'MyNewPassword2026!'});
 assert.equal(changed.status,200);assert.equal(changed.data.user.must_change_password,false);
 assert.equal((await api('/operations/records',provisional)).status,200);
 assert.equal((await api('/login',null,'POST',{email:'new-ops@example.test',password:'TemporaryPass2026!'})).status,401);
 const sessionTwo=await api('/login',null,'POST',{email:'new-ops@example.test',password:'MyNewPassword2026!',field:'operations'});assert.equal(sessionTwo.status,200);
 const security=await api('/me/security',provisional);assert.equal(security.status,200);assert.equal(security.data.otherSessions,1);assert.ok(security.data.sessionExpiresAt);
 const revoke=await api('/me/security/revoke-others',provisional,'POST');assert.equal(revoke.status,200);assert.equal(revoke.data.revoked,1);assert.equal((await api('/me',sessionTwo.data.token)).status,401);assert.equal((await api('/me',provisional)).status,200);
 const sessionThree=await api('/login',null,'POST',{email:'new-ops@example.test',password:'MyNewPassword2026!',field:'operations'});assert.equal(sessionThree.status,200);
 const personalChange=await api('/change-password',provisional,'POST',{currentPassword:'MyNewPassword2026!',newPassword:'MyPersonalPassword2026!'});assert.equal(personalChange.status,200);assert.equal((await api('/me',sessionThree.data.token)).status,401);
 assert.equal((await api('/me/locale',provisional,'PATCH',{locale:'ps'})).data.user.locale,'ps');assert.equal((await api('/me',provisional)).data.user.locale,'ps');
 const directory=await api('/users/directory?module=operations&q=new-ops&role=employee&status=active',admin);assert.equal(directory.status,200);assert.equal(directory.data.total,1);assert.equal(String(directory.data.members[0].id),String(created.data.id));assert.ok(directory.data.members[0].last_activity_at);assert.equal(directory.data.members[0].password_hash,undefined);
 assert.equal((await api('/users/directory?module=operations',provisional)).status,403);
 assert.equal((await api('/users/directory?module=not-real',admin)).status,400);
 assert.equal((await api('/users/directory?module=accounts',admin)).data.members.every(u=>u.role==='admin'),true);
 const account=await api('/users/'+created.data.id+'/impact',admin);assert.ok(account.data.user.last_login_at);
 assert.equal((await api('/users/'+created.data.id,admin,'PATCH',{active:false,account_version:null})).status,428);
 assert.equal((await api('/users/'+created.data.id,admin,'PATCH',{active:false,password:'short',account_version:account.data.user.account_version})).status,400);
 assert.equal((await api('/users/'+created.data.id+'/impact',admin)).data.user.active,true);
 const moved=await api('/users/'+created.data.id,admin,'PATCH',{role:'manager',module:'support',account_version:account.data.user.account_version});assert.equal(moved.status,200);assert.equal(moved.data.module,'support');
 assert.equal((await api('/users/'+created.data.id,admin,'PATCH',{active:false,account_version:account.data.user.account_version})).status,409);
 assert.equal((await api('/operations/records',provisional)).status,401);
 assert.equal((await api('/users/'+created.data.id,admin,'PATCH',{password:'AnotherTempPassword2026!'})).status,200);
 assert.equal((await api('/operations/records',provisional)).status,401);
});
