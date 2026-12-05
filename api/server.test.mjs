import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtempSync,rmSync} from 'node:fs';import {tmpdir} from 'node:os';import {join} from 'node:path';
const dir=mkdtempSync(join(tmpdir(),'fieldops-test-'));const port=44100+Math.floor(Math.random()*1000);
const child=spawn(process.execPath,['api/server.mjs'],{cwd:process.cwd(),env:{...process.env,DB_PATH:join(dir,'db.sqlite'),PORT:String(port)},stdio:'ignore'});
async function api(path,token,method='GET',body){const r=await fetch(`http://127.0.0.1:${port}/api${path}`,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json()}}
async function login(email,field){const r=await api('/login',null,'POST',{email,password:'DemoPass2026!',field});assert.equal(r.status,200);return r.data.token}
test('role isolation, assignment, ingestion and account shutdown',async t=>{
 t.after(()=>{child.kill();rmSync(dir,{recursive:true,force:true})});
 let ready=false;for(let i=0;i<80;i++){try{const r=await api('/health');if(r.status===200){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}assert.ok(ready,'API failed to start');
 const admin=await login('admin@demo.local'),logistics=await login('logistics@demo.local','logistics');
 assert.equal((await api('/operations/records',logistics)).status,403);
 assert.equal((await api('/logistics/records',logistics)).status,200);
 assert.equal((await api('/login',null,'POST',{email:'logistics@demo.local',password:'DemoPass2026!',field:'support'})).status,403);
 const csv='external_key,name,origin,destination,status\nSHIP-1,New dispatch,Kabul,Herat,Pending\nSHIP-1,Updated dispatch,Kabul,Mazar,In transit\nSHIP-2,Bad row,Kabul,Kandahar,Not valid\n';
 const imported=await api('/logistics/import',admin,'POST',{csv});assert.equal(imported.status,200);assert.deepEqual([imported.data.inserted,imported.data.updated,imported.data.rejected],[1,1,1]);
 const records=await api('/logistics/records?q=SHIP-1',logistics);assert.equal(records.data.total,1);assert.equal(records.data.records[0].name,'Updated dispatch');
 const id=records.data.records[0].id;
 assert.equal((await api(`/logistics/records/${id}`,logistics,'PATCH',{status:'Delivered'})).status,403);
 const user=(await api('/users',admin)).data.find(x=>x.email==='logistics@demo.local');
 assert.equal((await api(`/logistics/records/${id}/assign`,admin,'PATCH',{userId:user.id})).status,200);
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
 assert.equal((await api('/users/'+user.id,admin,'PATCH',{active:false})).status,200);
 assert.equal((await api('/logistics/records',logistics)).status,401);
 const created=await api('/users',admin,'POST',{name:'New Operations Employee',email:'new-ops@example.test',password:'TemporaryPass2026!',role:'employee',module:'operations'});
 assert.equal(created.status,201);assert.equal(created.data.must_change_password,true);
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
 assert.equal((await api('/users/'+created.data.id,admin,'PATCH',{password:'AnotherTempPassword2026!'})).status,200);
 assert.equal((await api('/operations/records',provisional)).status,401);
});
