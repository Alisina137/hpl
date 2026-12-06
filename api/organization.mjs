import {randomUUID} from 'node:crypto';
import {keys} from './modules.mjs';
export const onboarding=Object.freeze({
 admin:['organization','account_security','manager_training','backup_review','pilot_plan'],
 manager:['account_security','department_review','employee_handover','record_workflow','pilot_review'],
 employee:['account_security','workspace_review','task_workflow','file_privacy','feedback_review']
});
export const feedbackCategories=Object.freeze(['bug','usability','workflow','training','other']);
const stages=['planning','pilot','review','closed'],statuses=['open','reviewing','resolved'];
const fail=(status,message)=>Object.assign(Error(message),{httpStatus:status});
const clean=(value,max)=>{if(typeof value!=='string')return '';const text=value.normalize('NFKC').trim();return text.length<=max&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/.test(text)?text:''};
const version=v=>Number.isSafeInteger(v)&&v>0;
export const missingPilotSchema=e=>e?.code==='42P01';
export function configurationInput(body){
 const name=clean(body?.name,80),departments=body?.departments,stage=body?.stage;
 if(!name||/[\r\n]/.test(name)||!Array.isArray(departments)||departments.length>keys.length||departments.some(k=>!keys.includes(k))||new Set(departments).size!==departments.length||!stages.includes(stage)||!version(body?.version))throw fail(400,'Invalid organization settings');
 if(stage!=='planning'&&!departments.length)throw fail(400,'Select at least one pilot department');
 return {name,departments:keys.filter(k=>departments.includes(k)),stage,version:body.version};
}
export function feedbackInput(body){const message=clean(body?.message,1000),category=body?.category;if(!feedbackCategories.includes(category)||message.length<10)throw fail(400,'Feedback must contain 10 to 1000 characters');return {message,category}}
const publicConfig=row=>({name:row.name,departments:JSON.parse(row.pilot_departments),stage:row.pilot_stage,version:Number(row.version),updatedAt:Number(row.updated_at)});
const publicFeedback=row=>({id:row.id,module:row.module,category:row.category,message:row.message,status:row.status,version:Number(row.version),createdAt:Number(row.created_at),updatedAt:Number(row.updated_at)});
export async function getOrganization(db,user){
 const row=await db.prepare('SELECT * FROM organization_setup WHERE id=1').get();if(!row)throw fail(503,'Organization setup unavailable');
 const config=publicConfig(row),checks=await db.prepare('SELECT check_key FROM onboarding_checks WHERE user_id=? AND account_version=?').all(user.id,user.account_version);
 const completed=checks.map(c=>c.check_key).filter(k=>onboarding[user.role].includes(k));
 const result={config,onboarding:{required:onboarding[user.role],completed},departments:[]};
 if(user.role!=='employee'){
  const scope=user.role==='admin'?keys:[user.module];
  const staffScope=user.role==='admin'?'':' AND u.module=?',args=user.role==='admin'?[]:[user.module];
  const users=await db.prepare("SELECT u.id,u.role,u.module,u.active,u.must_change_password,u.account_version,u.last_login_at FROM users u WHERE u.active=1 AND u.role IN ('manager','employee')"+staffScope).all(...args);
  const progress=await db.prepare("SELECT c.user_id,c.account_version,c.check_key FROM onboarding_checks c JOIN users u ON u.id=c.user_id AND u.account_version=c.account_version WHERE u.active=1 AND u.role IN ('manager','employee')"+staffScope).all(...args);
  const done=new Map();
  for(const c of progress){const k=String(c.user_id)+':'+String(c.account_version);if(!done.has(k))done.set(k,new Set());done.get(k).add(c.check_key)}
  const ready=u=>!u.must_change_password&&!!u.last_login_at&&onboarding[u.role].every(k=>done.get(String(u.id)+':'+String(u.account_version))?.has(k));
  const counts=await db.prepare('SELECT module,COUNT(*) count FROM records WHERE archived_at IS NULL'+(user.role==='admin'?'':' AND module=?')+' GROUP BY module').all(...args);
  result.departments=scope.map(module=>{const members=users.filter(u=>Number(u.active)===1&&u.module===module&&u.role!=='admin'),managers=members.filter(u=>u.role==='manager'),employees=members.filter(u=>u.role==='employee');return {module,managers:managers.length,employees:employees.length,pendingPassword:members.filter(u=>u.must_change_password).length,readyManagers:managers.filter(ready).length,readyEmployees:employees.filter(ready).length,activeRecords:Number(counts.find(c=>c.module===module)?.count||0),selected:config.departments.includes(module)}});
 }
 return result;
}
export async function saveOrganization(db,user,body){
 if(user.role!=='admin')throw fail(403,'Admin access required');
 const input=configurationInput(body),current=await db.prepare('SELECT * FROM organization_setup WHERE id=1').get();if(!current)throw fail(503,'Organization setup unavailable');
 if(Number(current.version)!==input.version)throw fail(409,'Organization settings changed. Refresh and retry.');
 const allowed={planning:['planning','pilot'],pilot:['pilot','review'],review:['review','pilot','closed'],closed:['closed','planning']};
 if(!allowed[current.pilot_stage]?.includes(input.stage))throw fail(409,'Invalid pilot stage transition');
 if(current.pilot_stage==='pilot'&&input.stage==='pilot'&&JSON.stringify(input.departments)!==current.pilot_departments)throw fail(409,'Review the pilot before changing its departments');
 if(input.stage==='pilot'){
  const state=await getOrganization(db,user);
  if(state.onboarding.completed.length!==state.onboarding.required.length||input.departments.some(k=>{const d=state.departments.find(v=>v.module===k);return !d||!d.managers||!d.employees||d.readyManagers!==d.managers||d.readyEmployees!==d.employees}))throw fail(409,'Complete admin, manager and employee onboarding in every selected department first');
 }
 const changed=await db.prepare('UPDATE organization_setup SET name=?,pilot_departments=?,pilot_stage=?,version=version+1,updated_by=?,updated_at=? WHERE id=1 AND version=?').run(input.name,JSON.stringify(input.departments),input.stage,user.id,Date.now(),input.version);
 if(!changed.changes)throw fail(409,'Organization settings changed. Refresh and retry.');
 return getOrganization(db,user);
}
export async function setOnboarding(db,user,body){
 if(!onboarding[user.role]?.includes(body?.key)||typeof body.completed!=='boolean')throw fail(400,'Invalid onboarding step');
 if(body.completed)await db.prepare('INSERT INTO onboarding_checks(user_id,account_version,check_key,completed_at) VALUES(?,?,?,?) ON CONFLICT(user_id,account_version,check_key) DO NOTHING').run(user.id,user.account_version,body.key,Date.now());
 else await db.prepare('DELETE FROM onboarding_checks WHERE user_id=? AND account_version=? AND check_key=?').run(user.id,user.account_version,body.key);
 return getOrganization(db,user);
}
export async function listFeedback(db,user,query={}){
 const mine=user.role!=='admin',filter=query.status??'all';
 if(!['all',...statuses].includes(filter))throw fail(400,'Invalid feedback status');
 const where=[],args=[];
 if(mine){where.push('author_id=?');args.push(user.id)}
 if(filter!=='all'){where.push('status=?');args.push(filter)}
 const clause=where.length?' WHERE '+where.join(' AND '):'',total=Number((await db.prepare('SELECT COUNT(*) count FROM pilot_feedback'+clause).get(...args)).count);
 const page=Math.min(Math.max(1,Math.ceil(total/20)),Math.max(1,Number.parseInt(query.page,10)||1));
 const rows=await db.prepare('SELECT * FROM pilot_feedback'+clause+' ORDER BY created_at DESC,id DESC LIMIT 20 OFFSET ?').all(...args,(page-1)*20);
 return {items:rows.map(publicFeedback),total,page,pageSize:20};
}
export async function submitFeedback(db,user,body){
 const input=feedbackInput(body),now=Date.now(),recent=Number((await db.prepare('SELECT COUNT(*) count FROM pilot_feedback WHERE author_id=? AND created_at>?').get(user.id,now-86400000)).count);
 if(recent>=10)throw fail(429,'Daily feedback limit reached');
 const id=randomUUID();
 await db.prepare('INSERT INTO pilot_feedback(id,author_id,module,category,message,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?)').run(id,user.id,user.module??null,input.category,input.message,'open',now,now);
 return {id,status:'open'};
}
export async function reviewFeedback(db,user,id,body){
 if(user.role!=='admin')throw fail(403,'Admin access required');
 if(typeof id!=='string'||!/^[a-f0-9-]{36}$/.test(id)||!statuses.includes(body?.status)||!version(body?.version))throw fail(400,'Invalid feedback update');
 const row=await db.prepare('SELECT * FROM pilot_feedback WHERE id=?').get(id);if(!row)throw fail(404,'Feedback not found');
 if(Number(row.version)!==body.version)throw fail(409,'Feedback changed. Refresh and retry.');
 const transitions={open:['reviewing','resolved'],reviewing:['open','resolved'],resolved:['open']};
 if(!transitions[row.status].includes(body.status))throw fail(409,'Invalid feedback status transition');
 const result=await db.prepare('UPDATE pilot_feedback SET status=?,version=version+1,updated_at=?,reviewed_by=? WHERE id=? AND version=?').run(body.status,Date.now(),user.id,id,body.version);
 if(!result.changes)throw fail(409,'Feedback changed. Refresh and retry.');
 return {id,status:body.status};
}
