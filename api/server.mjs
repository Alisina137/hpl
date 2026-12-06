import {attachmentAccess,canRemoveAttachment,validAttachmentId,validateAttachment,verifyStoredAttachment,publicAttachment,scanValue,matchScan,maxAttachmentBytes,maxAttachmentsPerRecord,maxAttachmentStorage} from './mobile-attachments.mjs';
import {notificationFeed,markNotices,validPushToken,pushEnabled} from './mobile-notifications.mjs';
import {startPushWorker} from './mobile-push.mjs';
import {kabulDay,classify,dashboardSummary,dashboardFilters} from './mobile-dashboard.mjs';
import {retentionDays,reportExpired} from './retention.mjs';
import {apiSecurity,originAllowlist,authLimiters,passwordWithinBcryptLimit,validPassword,createLimiter} from './security.mjs';
import express from 'express';
import {recordView} from './record-privacy.mjs';
import {sessionLifetimeMs,accountWriteLimiter} from './security.mjs';
import {runtimePrivilegeAudit,retentionInventory} from './data-governance.mjs';
import {getMaintenance} from './maintenance.mjs';
import {getReleaseReadiness} from './release-readiness.mjs';
import {getOrganization,saveOrganization,setOnboarding,listFeedback,submitFeedback,reviewFeedback,missingPilotSchema} from './organization.mjs';
import {createMonitoring,createReadiness,safeErrorCode} from './monitoring.mjs';
import {apiErrorHandler} from './api-errors.mjs';
import bcrypt from 'bcryptjs';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {db} from './db.mjs';
import {modules,keys,statusChoices,requiresReason,normalizeSerial} from './modules.mjs';
import {validateRow} from './importer.mjs';
import {buildImportPlan,publicPreview} from './import-preview.mjs';
import {recordFilters,recordOrder} from './record-filters.mjs';
import {collaboration,addCollaboration} from './record-collaboration.mjs';
import {mobileRecordQuery,filterMobileRows,metricSql} from './mobile-records.mjs';
import {calendarQuery,monthSchedule} from './mobile-calendar.mjs';
import {safeCsvCell,serializeCsv,exportOptions,exportRow} from './csv-export.mjs';
import {reportLimit,reportQuery,buildReport} from './analytics.mjs';
import {bulkAssignmentInput} from './bulk-assignment.mjs';
import {createReadBudget,expensiveRead,scanPage} from './work-budget.mjs';
import {auditKinds,kindSQL,diff,recordChanges,accountChanges,appendAudit,auditView,auditDate,accountSubjectMatches} from './audit.mjs';
const app=express();app.disable('x-powered-by');
const proxyHops=process.env.TRUST_PROXY_HOPS||'0';if(!/^[01]$/.test(proxyHops))throw Error('TRUST_PROXY_HOPS must be 0 or 1');app.set('trust proxy',Number(proxyHops));
const monitoring=createMonitoring(),readBudget=createReadBudget();
app.use(monitoring.request);
app.use('/api',apiSecurity(originAllowlist()));
const readiness=createReadiness(async()=>{await db.prepare('SELECT id FROM users LIMIT 1').get()});
const revision=()=>{const value=process.env.RENDER_GIT_COMMIT||process.env.SOURCE_COMMIT||'local';return /^[a-f0-9]{7,64}$/.test(value)?value:'local'};
app.use('/api',(req,res,next)=>monitoring.isDraining()?res.status(503).json({error:'Service temporarily unavailable',requestId:req.requestId}):next());
const reportDays=retentionDays();
for(const role of ['admin','manager','employee'])sessionLifetimeMs(role);
const limits=authLimiters(),accountWrites=accountWriteLimiter(),dummyHash=bcrypt.hashSync(randomBytes(24).toString('hex'),12);
const normalJson=express.json({limit:'1mb'}),importJson=express.json({limit:'4mb'}),attachmentJson=express.json({limit:'3mb',inflate:false});
const attachmentUploadPath=/^\/api\/[^/]+\/records\/[^/]+\/attachments\/?$/i;
app.use((req,res,next)=>{
 // Large attachment bodies are accepted only after authentication and scope checks.
 if(req.method==='POST'&&attachmentUploadPath.test(req.path))return next();
 return req.method==='POST'&&/^\/api\/[^/]+\/import(?:\/preview)?\/?$/.test(req.path)?importJson(req,res,next):normalJson(req,res,next);
});
const attachmentUploads=createLimiter({limit:30,windowMs:600000}),attachmentDownloads=createLimiter({limit:120,windowMs:600000});
const attachmentLimit=limiter=>(req,res,next)=>{const result=limiter.take(String(req.user.id));if(!result.ok){res.set('Retry-After',String(result.retryAfter));return fail(res,429,'Too many attempts. Try again later.')}next()};
const publicUser=u=>({id:u.id,name:u.name,email:u.email,role:u.role,module:u.module,active:!!u.active,must_change_password:!!u.must_change_password,locale:u.locale||'en',account_version:Number(u.account_version),last_login_at:u.last_login_at??null,created_at:u.created_at??null});
const hash=t=>createHash('sha256').update(t).digest('hex');
const fail=(res,code,message)=>res.status(code).json({error:message});
const realPostgres=Boolean(process.env.DATABASE_URL&&!process.env.DATABASE_URL.startsWith('pg-mem://'));
const accountError=(status,message)=>Object.assign(Error(message),{httpStatus:status});
async function lockAccounts(){if(realPostgres)await db.prepare('SELECT pg_advisory_xact_lock(61710716)').get()}
async function verifySession(req){
 const actor=await db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1').get(hash(req.token),Date.now());
 if(!actor||actor.role!==req.user.role||actor.module!==req.user.module||actor.must_change_password)throw accountError(401,'Session changed. Sign in again.');
}
const validId=value=>(typeof value==='number'||typeof value==='string')&&/^[1-9][0-9]{0,14}$/.test(String(value));
async function accountAudit(actor,subject,action,details={}){
 const module=subject.module||'accounts';
 const changes=accountChanges(details);
 if(action==='created')changes.push(diff('Role',null,subject.role),diff('Workspace',null,subject.module),diff('Active',null,Boolean(subject.active)));
 if(action==='language changed')changes.push(diff('Language',details.before,details.after));
 await appendAudit(db,{module,actorId:actor.id,action:'account '+action+' — '+JSON.stringify({accountId:String(subject.id),...details}),kind:'account',details:{accountId:String(subject.id),changes,...Object.fromEntries(['releasedAssignments','passwordReset','count'].filter(k=>Object.hasOwn(details,k)).map(k=>[k,details[k]]))}});
}
async function eligibleAssignee(id,module){if(!validId(id))return null;return db.prepare("SELECT id FROM users WHERE id=? AND module=? AND active=1 AND role='employee'").get(id,module)}
async function releaseAssignments(target,actor){
 const rows=await db.prepare('SELECT id,module FROM records WHERE assigned_to=? AND archived_at IS NULL').all(target.id);
 // Version increment invalidates any form opened before account access changed.
 for(const row of rows){
  const result=await db.prepare('UPDATE records SET assigned_to=NULL,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND assigned_to=? AND archived_at IS NULL').run(row.id,target.id);
  if(result.changes)await appendAudit(db,{module:row.module,recordId:row.id,actorId:actor.id,action:'unassigned — account access changed; previous assignee #'+target.id,kind:'assignment',details:{changes:[diff('Assignee ID',String(target.id),null)]}});
 }
 return rows.length;
}
const duplicate=e=>e.code==='23505'||e.code?.startsWith('SQLITE_CONSTRAINT')||e.errcode===2067||e.errcode===1555;
const conflictMessage=e=>String(e.constraint||e.message).includes('inventory_serial_unique')?'Inventory serial number already exists':'Record key or inventory serial already exists';
async function serialExists(module,payload,excludeId){
 const serial=normalizeSerial(payload.serial);
 if(module!=='inventory'||!serial)return false;
 // Portable preflight; the real database unique index enforces concurrent writes.
 const rows=await db.prepare("SELECT id,payload FROM records WHERE module='inventory'").all();
 return rows.some(r=>String(r.id)!==String(excludeId)&&normalizeSerial(JSON.parse(r.payload).serial)===serial);
}
app.post('/api/login',limits.login,async(req,res)=>{
 const {email,password,field}=req.body||{};
 if(typeof email!=='string'||!passwordWithinBcryptLimit(password)||email.length>254||(field!=null&&field!==''&&(typeof field!=='string'||!Object.hasOwn(modules,field))))return fail(res,401,'Invalid credentials');
 try{
 const candidate=await db.prepare('SELECT * FROM users WHERE email=? COLLATE NOCASE').get(email.trim());
 const matched=await bcrypt.compare(password,candidate?.password_hash||dummyHash);
 if(!candidate||!candidate.active||!matched)throw accountError(401,'Invalid credentials');
 const result=await db.transaction(async()=>{
  await lockAccounts();
  const user=await db.prepare('SELECT * FROM users WHERE id=?').get(candidate.id);
  if(!user||!user.active||user.password_hash!==candidate.password_hash||user.email!==candidate.email)throw accountError(401,'Invalid credentials');
  if(field&&user.role!=='admin'&&field!==user.module)throw accountError(403,'This account is not assigned to that workspace');
  await db.prepare('DELETE FROM sessions WHERE token_hash IN (SELECT token_hash FROM sessions WHERE expires_at<=? ORDER BY expires_at LIMIT 200)').run(Date.now());
  const token=randomBytes(32).toString('hex');await db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hash(token),user.id,Date.now()+sessionLifetimeMs(user.role));
  await db.prepare('UPDATE users SET last_login_at=CURRENT_TIMESTAMP WHERE id=?').run(user.id);
  return {token,user:publicUser(await db.prepare('SELECT * FROM users WHERE id=?').get(user.id))};
 });req.clearLoginLimit();res.json(result);
 }catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
});
async function auth(req,res,next){
 const token=(req.headers.authorization||'').match(/^Bearer ([a-f0-9]{64})$/)?.[1];
 if(!token)return fail(res,401,'Please sign in');
 const user=await db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1').get(hash(token),Date.now());
 if(!user)return fail(res,401,'Session expired');req.user=user;req.token=token;next();
}
function scope(req,res,next){
 if(!Object.hasOwn(modules,req.params.module))return fail(res,404,'Unknown workspace');
 if(req.user.role!=='admin'&&req.user.module!==req.params.module)return fail(res,403,'Workspace access denied');next();
}
app.get('/api/live',(_req,res)=>res.json({ok:true,revision:revision()}));
app.get('/api/health',async(_req,res)=>{const state=await readiness();res.status(state.ok?200:503).json({ok:state.ok,revision:revision()})});
app.use('/api',auth);
app.get('/api/me',(req,res)=>res.json({user:publicUser(req.user),modules:req.user.role==='admin'?keys:[req.user.module]}));
app.post('/api/logout',async(req,res)=>{await db.transaction(async()=>{await lockAccounts();await db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hash(req.token))});res.json({ok:true})});
app.post('/api/change-password',limits.password,async(req,res)=>{
 const current=req.body?.currentPassword,replacement=req.body?.newPassword;
 if(!passwordWithinBcryptLimit(current))return fail(res,400,'Current password is incorrect');
 if(!validPassword(replacement))return fail(res,400,'New password must contain at least 10 characters and at most 72 UTF-8 bytes');
 if(!await bcrypt.compare(current,req.user.password_hash))return fail(res,400,'Current password is incorrect');
 if(current===replacement)return fail(res,400,'Choose a different password');
 const replacementHash=await bcrypt.hash(replacement,12);
 try{await db.transaction(async()=>{
  await lockAccounts();
  const fresh=await db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1').get(hash(req.token),Date.now());
  if(!fresh||fresh.password_hash!==req.user.password_hash)throw accountError(401,'Account changed. Sign in again.');
  await db.prepare('UPDATE users SET password_hash=?,must_change_password=0,account_version=account_version+1 WHERE id=?').run(replacementHash,req.user.id);
  await db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').run(req.user.id,hash(req.token));
  await accountAudit(req.user,fresh,'password changed');
 });}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
 req.clearPasswordLimit();res.json({user:publicUser(await db.prepare('SELECT * FROM users WHERE id=?').get(req.user.id))});
});
app.patch('/api/me/locale',async(req,res)=>{
 if(!['en','fa','ps'].includes(req.body?.locale))return fail(res,400,'Unsupported language');
 try{
 const user=await db.transaction(async()=>{
  await lockAccounts();
  const fresh=await db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>? AND u.active=1').get(hash(req.token),Date.now());
  if(!fresh)throw accountError(401,'Session changed. Sign in again.');
  if(fresh.locale!==req.body.locale){
   await db.prepare('UPDATE users SET locale=? WHERE id=?').run(req.body.locale,fresh.id);
   await accountAudit(fresh,fresh,'language changed',{before:fresh.locale,after:req.body.locale});
  }
  return publicUser(await db.prepare('SELECT * FROM users WHERE id=?').get(fresh.id));
 });res.json({user});
 }catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
});
app.use('/api',(req,res,next)=>req.user.must_change_password?fail(res,403,'Change your temporary password to continue'):next());
app.get('/api/admin/diagnostics',async(req,res)=>{if(req.user.role!=='admin')return fail(res,403,'Admin access required');try{await verifySession(req)}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}const state=await readiness();return dashboardResponse(req,res,()=>({revision:revision(),database:{ready:state.ok,checkedAt:new Date(state.checkedAt).toISOString(),pool:db.poolSnapshot?.()??null},readBudget:readBudget.snapshot(),...monitoring.snapshot()}))});
// Organization and pilot routes precede department middleware. Old schema remains
// operational until the separately approved additive migration is applied.
const pilotResponse=(work)=>async(req,res)=>{
 try{const data=await db.transaction(async()=>{await lockAccounts();await verifySession(req);const fresh=await db.prepare('SELECT id,role,module,account_version FROM users WHERE id=?').get(req.user.id);return work(req,fresh)});res.json(data)}
 catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);if(missingPilotSchema(e))return fail(res,503,'Organization setup requires database migration 011');throw e}
};
app.get('/api/admin/data-governance',pilotResponse(async(_req,user)=>{
 if(user.role!=='admin')throw accountError(403,'Admin access required');
 return {runtimePrivileges:realPostgres?await runtimePrivilegeAudit(db):null,retention:await retentionInventory(db,{days:reportDays,postgres:realPostgres}),mfaEnforced:false,restoreVerified:false};
}));
app.get('/api/admin/maintenance',pilotResponse(async(_req,user)=>{
 if(user.role!=='admin')throw accountError(403,'Admin access required');
 // Never call readiness's pool query from outside its cache while holding
 // the account lock; the session and database query below are already live.
 return getMaintenance(db,{health:{ok:true},push:monitoring.snapshot().push,realPostgres});
}));
app.get('/api/admin/release-readiness',pilotResponse((_req,user)=>{
 if(user.role!=='admin')throw accountError(403,'Admin access required');
 return getReleaseReadiness(db,user,{revision:revision(),realPostgres,pushAvailable:pushEnabled()});
}));
app.get('/api/organization',pilotResponse((_req,user)=>getOrganization(db,user)));
app.patch('/api/organization',pilotResponse((req,user)=>saveOrganization(db,user,req.body)));
app.patch('/api/me/onboarding',pilotResponse((req,user)=>setOnboarding(db,user,req.body)));
app.get('/api/pilot/feedback',pilotResponse((req,user)=>listFeedback(db,user,req.query)));
app.post('/api/pilot/feedback',pilotResponse((req,user)=>submitFeedback(db,user,req.body)));
app.patch('/api/pilot/feedback/:id',pilotResponse((req,user)=>reviewFeedback(db,user,req.params.id,req.body)));
app.get('/api/modules',(req,res)=>res.json(Object.fromEntries(Object.entries(modules).filter(([k])=>req.user.role==='admin'||req.user.module===k))));
app.get('/api/me/security',async(req,res)=>{
 return dashboardResponse(req,res,async()=>{
 const sessions=await db.prepare('SELECT count(*) count FROM sessions WHERE user_id=? AND expires_at>? AND token_hash<>?').get(req.user.id,Date.now(),hash(req.token));
 const current=await db.prepare('SELECT expires_at FROM sessions WHERE token_hash=?').get(hash(req.token));
 return {otherSessions:Number(sessions.count),sessionExpiresAt:current?new Date(Number(current.expires_at)).toISOString():null,lastLoginAt:req.user.last_login_at??null}});
});
app.post('/api/me/security/revoke-others',async(req,res)=>{
 try{const revoked=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  const result=await db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash<>?').run(req.user.id,hash(req.token));
  await accountAudit(req.user,req.user,'other sessions revoked',{count:result.changes});
  return result.changes;
 });res.json({revoked});}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
});
app.get('/api/users/directory',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 return dashboardResponse(req,res,async()=>{
 const admin=req.user.role==='admin',requested=String(req.query.module|| (admin?'all':req.user.module)),state=String(req.query.status||'all'),role=String(req.query.role||'all'),q=String(req.query.q||'').trim().slice(0,100);
 if(!admin&&requested!==req.user.module)throw accountError(403,'Workspace access denied');
 if(!['all','accounts',...keys].includes(requested)||!['all','active','inactive','pending'].includes(state)||!['all','admin','manager','employee'].includes(role))throw accountError(400,'Invalid directory filter');
 const args=[],clauses=['1=1'];
 if(requested==='accounts')clauses.push("role='admin'");
 else if(requested!=='all'){clauses.push('module=?');args.push(requested)}
 if(state==='active')clauses.push('active=1');
 if(state==='inactive')clauses.push('active=0');
 if(state==='pending')clauses.push('active=1 AND must_change_password=1');
 if(role!=='all'){clauses.push('role=?');args.push(role)}
 if(q){const pattern='%'+q.toLowerCase().replace(/[\\%_]/g,ch=>'\\'+ch)+'%';clauses.push("(LOWER(name) LIKE ? ESCAPE '\\' OR LOWER(email) LIKE ? ESCAPE '\\')");args.push(pattern,pattern)}
 const where=clauses.join(' AND '),size=20,total=Number((await db.prepare('SELECT count(*) count FROM users WHERE '+where).get(...args)).count);
 const page=Math.min(Math.max(1,Math.ceil(total/size)),Math.max(1,Number.parseInt(req.query.page,10)||1));
 const rows=await db.prepare('SELECT * FROM users WHERE '+where+' ORDER BY LOWER(name),id LIMIT 20 OFFSET ?').all(...args,(page-1)*size);
 let activity=new Map();
 if(rows.length){
  const scoped=keys.includes(requested),ids=rows.map(u=>u.id),events=await db.prepare('SELECT actor_id,MAX(created_at) AS last_activity_at FROM audit WHERE actor_id IN ('+ids.map(()=>'?').join(',')+')'+(scoped?' AND module=?':'')+' GROUP BY actor_id').all(...ids,...(scoped?[requested]:[]));
  activity=new Map(events.map(e=>[String(e.actor_id),e.last_activity_at]));
 }
 return {members:rows.map(u=>({...publicUser(u),last_activity_at:activity.get(String(u.id))??null})),total,page,pageSize:size}});
});
app.get('/api/users',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 return dashboardResponse(req,res,async()=>{
 const users=req.user.role==='admin'?await db.prepare('SELECT * FROM users ORDER BY id').all():await db.prepare('SELECT * FROM users WHERE module=? ORDER BY id').all(req.user.module);
 return users.map(publicUser)});
});
app.post('/api/users',accountWrites,async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 const {name,email,password,role,module}=req.body||{};
 if(typeof name!=='string'||!name.trim()||name.trim().length>120||typeof email!=='string'||email.trim().length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())||!validPassword(password))return fail(res,400,'Name, valid email and password (10 characters minimum, 72 UTF-8 bytes maximum) required');
 if(req.user.role==='manager'&&(role!=='employee'||module!==req.user.module))return fail(res,403,'Managers can only add employees to their workspace');
 if(!['admin','manager','employee'].includes(role)||(role!=='admin'&&!Object.hasOwn(modules,module)))return fail(res,400,'Invalid role or workspace');
 const passwordHash=await bcrypt.hash(password,12);
 try{
  const result=await db.transaction(async()=>{
   await lockAccounts();await verifySession(req);
   const inserted=await db.prepare('INSERT INTO users(name,email,password_hash,role,module,must_change_password) VALUES(?,?,?,?,?,1)').run(name.trim(),email.trim().toLowerCase(),passwordHash,role,role==='admin'?null:module);
   const user=await db.prepare('SELECT * FROM users WHERE id=?').get(inserted.lastInsertRowid);
   await accountAudit(req.user,user,'created',{role:user.role,module:user.module});
   return publicUser(user);
  });res.status(201).json(result);
 }catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);if(duplicate(e))return fail(res,409,'Email already exists');throw e}
});
app.get('/api/users/:id/impact',async(req,res)=>{
 if(req.user.role!=='admin')return fail(res,403,'Admin access required');
 if(!validId(req.params.id))return fail(res,404,'User not found');
 return dashboardResponse(req,res,async()=>{
 const target=await db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
 if(!target)throw accountError(404,'User not found');
 const activeAssignments=Number((await db.prepare('SELECT count(*) count FROM records WHERE assigned_to=? AND archived_at IS NULL').get(target.id)).count);
 const archivedAssignments=Number((await db.prepare('SELECT count(*) count FROM records WHERE assigned_to=? AND archived_at IS NOT NULL').get(target.id)).count);
 return {user:publicUser(target),activeAssignments,archivedAssignments,self:String(target.id)===String(req.user.id)}});
});
app.patch('/api/users/:id',accountWrites,async(req,res)=>{
 if(req.user.role!=='admin')return fail(res,403,'Admin access required');
 if(!validId(req.params.id))return fail(res,404,'User not found');
 if(String(req.params.id)===String(req.user.id))return fail(res,400,'Cannot change your own account here');
 const body=req.body||{};
 if(Object.keys(body).some(k=>!['active','password','role','module','account_version'].includes(k)))return fail(res,400,'Unsupported account change');
 if(!Number.isInteger(body.account_version)||body.account_version<1)return fail(res,428,'Account version required; reload member details');
 if(Object.hasOwn(body,'active')&&typeof body.active!=='boolean')return fail(res,400,'Invalid account status');
 if(Object.hasOwn(body,'password')&&!validPassword(body.password))return fail(res,400,'Password must contain at least 10 characters and at most 72 UTF-8 bytes');
 if(Object.hasOwn(body,'role')&&!['admin','manager','employee'].includes(body.role))return fail(res,400,'Invalid role');
 const replacementHash=Object.hasOwn(body,'password')?await bcrypt.hash(body.password,12):null;
 try{
  const result=await db.transaction(async()=>{
   await lockAccounts();await verifySession(req);
   const target=await db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id);
   if(!target)throw accountError(404,'User not found');
   if(Number(target.account_version)!==body.account_version)throw accountError(409,'Account changed since it was opened. Reload member details.');
   const role=body.role??target.role,active=body.active??Boolean(target.active);
   const module=role==='admin'?null:(Object.hasOwn(body,'module')?body.module:target.module);
   if(role!=='admin'&&!Object.hasOwn(modules,module))throw accountError(400,'Select a valid workspace');
   const accessChanged=role!==target.role||module!==target.module,activeChanged=active!==Boolean(target.active),reset=Object.hasOwn(body,'password');
   if(!accessChanged&&!activeChanged&&!reset)return {...publicUser(target),releasedAssignments:0};
   if(target.role==='admin'&&target.active&&(!active||role!=='admin')){
    const count=Number((await db.prepare("SELECT count(*) count FROM users WHERE role='admin' AND active=1").get()).count);
    if(count<=1)throw accountError(409,'At least one active administrator is required');
   }
   const revoke=accessChanged||!active||reset;
   const released=(!active||accessChanged)?await releaseAssignments(target,req.user):0;
   const changed=await db.prepare('UPDATE users SET role=?,module=?,active=?,password_hash=?,must_change_password=?,account_version=account_version+1 WHERE id=? AND account_version=?').run(role,module,active?1:0,reset?replacementHash:target.password_hash,reset?1:target.must_change_password,target.id,body.account_version);
   if(!changed.changes)throw accountError(409,'Account changed; reload member details');
   if(revoke)await db.prepare('DELETE FROM sessions WHERE user_id=?').run(target.id);
   const current=await db.prepare('SELECT * FROM users WHERE id=?').get(target.id);
   const details={before:{role:target.role,module:target.module,active:Boolean(target.active)},after:{role,module,active},passwordReset:reset,releasedAssignments:released};
   await accountAudit(req.user,target,activeChanged?(active?'reactivated':'deactivated'):accessChanged?'access changed':'temporary password reset',details);
   if(current.module!==target.module)await accountAudit(req.user,current,'access received',details);
   return {...publicUser(current),releasedAssignments:released};
  });res.json(result);
 }catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
});
async function workspaceSummary(module,user){
 const grouped=await db.prepare('SELECT status,assigned_to,COUNT(*) count FROM records WHERE module=? AND archived_at IS NULL GROUP BY status,assigned_to').all(module);
 const counts=new Map();let total=0,assigned=0,mine=0;
 for(const row of grouped){const n=Number(row.count);total+=n;counts.set(row.status,(counts.get(row.status)||0)+n);if(row.assigned_to!=null)assigned+=n;if(String(row.assigned_to)===String(user.id))mine+=n}
 const last=user.role==='employee'?null:await db.prepare('SELECT id,module,actor_id,inserted,updated,rejected,unchanged,superseded,errors,source_name,created_at FROM imports WHERE module=? ORDER BY id DESC LIMIT 1').get(module);
 const archived=user.role==='employee'?0:Number((await db.prepare('SELECT count(*) count FROM records WHERE module=? AND archived_at IS NOT NULL').get(module)).count);
 return {total,archived,assigned,unassigned:total-assigned,myAssignments:mine,byStatus:[...counts].map(([status,count])=>({status,count})),lastImport:last?{...last,errors:reportExpired(last.created_at,reportDays)?[]:JSON.parse(last.errors),report_expired:reportExpired(last.created_at,reportDays)}:null};
}
app.get('/api/overview',async(req,res)=>{
 if(req.user.role!=='admin')return fail(res,403,'Admin access required');
 return dashboardResponse(req,res,async()=>{const summaries=[];for(const key of keys)summaries.push([key,await workspaceSummary(key,req.user)]);return Object.fromEntries(summaries)});
});
const auditFrom=' FROM audit JOIN users ON users.id=audit.actor_id LEFT JOIN records ON records.id=audit.record_id AND records.module=audit.module';
const auditSelect='SELECT audit.*,users.name AS actor,records.external_key AS external_key,'+kindSQL+' AS kind';
async function auditPage(module,user,query,recordId=null){
 const kind=String(query.kind||'all'),actor=String(query.actor||''),from=String(query.from||''),to=String(query.to||''),record=String(query.record||'').trim(),args=[module],clauses=['audit.module=?'];
 if(kind!=='all'&&!auditKinds.includes(kind))throw accountError(400,'Invalid event type');
 if(kind!=='all'){clauses.push(kindSQL+'=?');args.push(kind)}
 if(actor){if(!validId(actor))throw accountError(400,'Invalid actor');clauses.push('audit.actor_id=?');args.push(actor)}
 if(recordId!=null){clauses.push('audit.record_id=?');args.push(recordId)}
 if(record){if(!validId(record))throw accountError(400,'Record ID must be a positive number');clauses.push('audit.record_id=?');args.push(record)}
 if(from&&to&&from>to)throw accountError(400,'Start date must not follow end date');
 for(const [value,end] of [[from,false],[to,true]])if(value){
  let bound;try{bound=auditDate(value,end)}catch(e){throw accountError(400,e.message)}
  clauses.push('audit.created_at'+(end?'<?':'>=?'));
  args.push(process.env.DATABASE_URL?bound:bound.slice(0,19).replace('T',' '));
 }
 if(user.role==='employee'){
  clauses.push("audit.record_id IS NOT NULL AND records.assigned_to=? AND records.archived_at IS NULL AND "+kindSQL+" NOT IN ('account','export')");
  args.push(user.id);
 }
 const where=' WHERE '+clauses.join(' AND '),size=20;
 const total=Number((await db.prepare('SELECT count(*) count'+auditFrom+where).get(...args)).count);
 const page=Math.min(Math.max(1,Math.ceil(total/size)),Math.max(1,Number.parseInt(query.page,10)||1));
 const rows=await db.prepare(auditSelect+auditFrom+where+' ORDER BY audit.id DESC LIMIT 20 OFFSET ?').all(...args,(page-1)*size);
 return {events:rows.map(row=>auditView(row,user)),total,page,pageSize:size};
}
async function activity(req,res,module){
 if(req.user.role==='employee'||module==='accounts'&&req.user.role!=='admin')return fail(res,403,'Manager access required');
 try{
  const response=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  const result=await auditPage(module,req.user,req.query);
  const groups=await db.prepare('SELECT '+kindSQL+' AS kind,count(*) AS count FROM audit WHERE audit.module=? GROUP BY '+kindSQL).all(module);
  const actors=await db.prepare('SELECT users.id,users.name FROM audit JOIN users ON users.id=audit.actor_id WHERE audit.module=? GROUP BY users.id,users.name ORDER BY users.name,users.id LIMIT 100').all(module);
  return {...result,counts:Object.fromEntries(groups.map(r=>[r.kind,Number(r.count)])),actors};
  });res.set('Cache-Control','no-store').json(response);
 }catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
}
// Administrator-only subject history, across workspace transfers. Never expose raw details.
app.get('/api/users/:id/history',async(req,res)=>{
 if(req.user.role!=='admin')return fail(res,403,'Admin access required');
 if(!validId(req.params.id))return fail(res,404,'User not found');
 try{const result=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  if(!await db.prepare('SELECT id FROM users WHERE id=?').get(req.params.id))throw accountError(404,'User not found');
  const rows=await db.prepare(auditSelect+auditFrom+' WHERE '+kindSQL+'=? ORDER BY audit.id DESC').all('account');
  const matches=rows.filter(row=>accountSubjectMatches(row,req.params.id)),total=matches.length,pageSize=20,page=Math.min(Math.max(1,Math.ceil(total/pageSize)),Math.max(1,Number.parseInt(req.query.page,10)||1));
  return {events:matches.slice((page-1)*pageSize,page*pageSize).map(row=>auditView(row,req.user)),total,page,pageSize};
 });res.set('Cache-Control','no-store').json(result)}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
});

app.get('/api/account-activity',async(req,res)=>activity(req,res,'accounts'));

// Dashboard endpoints are separate from the existing web summary contract.
async function dashboardRows(module,user){
 const mine=user.role==='employee';
 return db.prepare('SELECT id,module,external_key,name,status,assigned_to,payload,updated_at,archived_at FROM records WHERE module=? AND archived_at IS NULL'+(mine?' AND assigned_to=?':'')+' ORDER BY updated_at DESC,id DESC').all(module,...(mine?[user.id]:[]));
}
async function dashboardResponse(req,res,work){
 const release=expensiveRead(req.path,req.method)?readBudget.enter():()=>{};
 if(!release){res.set('Retry-After','3');return fail(res,429,'Service busy. Retry in a moment.')}
 try{const data=await db.transaction(async()=>{await lockAccounts();if(req.method==='GET'&&res.destroyed)throw accountError(499,'Request cancelled');await verifySession(req);return work()});if(!res.destroyed)res.json(data)}catch(e){if(e.httpStatus){if(!res.destroyed)return fail(res,e.httpStatus,e.message);return}throw e}finally{release()}
}
app.get('/api/mobile-dashboard',async(req,res)=>{
 if(req.user.role!=='admin')return fail(res,403,'Admin access required');
 return dashboardResponse(req,res,async()=>{
  const day=kabulDay(),staff=await db.prepare('SELECT id,name,role,module,active FROM users').all(),departments={};
  for(const module of keys)departments[module]=dashboardSummary(module,await dashboardRows(module,req.user),staff,day);
  const counts=Object.fromEntries(dashboardFilters.map(key=>[key,keys.reduce((sum,module)=>sum+departments[module].counts[key],0)]));
  return {day,counts,staff:{active:staff.filter(u=>u.active&&u.role!=='admin').length,employees:staff.filter(u=>u.active&&u.role==='employee').length,administrators:staff.filter(u=>u.active&&u.role==='admin').length},departments};
 });
});
// Notification routes before /api/:module scope. All operations revalidate the live session.
const noticeResponse=(req,res,work)=>dashboardResponse(req,res,async()=>{res.set('Cache-Control','no-store');return work()});
app.get('/api/me/notifications',async(req,res)=>noticeResponse(req,res,async()=>{const feed=await notificationFeed(db,req.user);const device=await db.prepare('SELECT push_token FROM mobile_push_devices WHERE session_hash=?').get(hash(req.token));return {...feed,pushAvailable:pushEnabled(),pushRegistered:!!device}}));
app.post('/api/me/notifications/read',async(req,res)=>noticeResponse(req,res,async()=>{const feed=await markNotices(db,req.user,req.body?.keys);const device=await db.prepare('SELECT push_token FROM mobile_push_devices WHERE session_hash=?').get(hash(req.token));return {...feed,pushAvailable:pushEnabled(),pushRegistered:!!device}}));
app.post('/api/me/push',async(req,res)=>noticeResponse(req,res,async()=>{
 if(!pushEnabled())throw accountError(503,'Push notifications are not configured');
 const token=req.body?.token;if(!validPushToken(token))throw accountError(400,'Invalid push token');
 const session=hash(req.token),feed=await notificationFeed(db,req.user);
 await db.prepare('DELETE FROM mobile_push_devices WHERE session_hash=? OR push_token=?').run(session,token);
 await db.prepare('INSERT INTO mobile_push_devices(push_token,session_hash,seen_keys,checked_at) VALUES(?,?,?,?)').run(token,session,JSON.stringify(feed.items.map(n=>n.key)),Date.now());
 return {registered:true};
}));
app.delete('/api/me/push',async(req,res)=>noticeResponse(req,res,async()=>{await db.prepare('DELETE FROM mobile_push_devices WHERE session_hash=?').run(hash(req.token));return {registered:false}}));

app.use('/api/:module',scope);
// Attachments have stricter record-level access than the legacy record detail route.
async function attachmentRecord(req,write=false){if(!validId(req.params.id))throw accountError(404,'Record not found');const row=await db.prepare('SELECT id,module,assigned_to,archived_at FROM records WHERE id=? AND module=?').get(req.params.id,req.params.module);if(!attachmentAccess(req.user,row))throw accountError(404,'Record not found');if(write&&row.archived_at)throw accountError(409,'Archived records are read-only until restored.');return row}
const attachmentResponse=(req,res,work)=>dashboardResponse(req,res,async()=>{res.set('Cache-Control','no-store');return work()});
app.get('/api/:module/scan-lookup',async(req,res)=>attachmentResponse(req,res,async()=>{
 const code=scanValue(req.query.code),module=req.params.module,employee=req.user.role==='employee';
 const base='SELECT id,module,external_key,name,status,payload FROM records WHERE module=? AND archived_at IS NULL'+(employee?' AND assigned_to=?':'');
 const args=employee?[module,req.user.id]:[module];
 const rows=module==='inventory'?await db.prepare(base+' ORDER BY id').all(...args):await db.prepare(base+' AND external_key=?').all(...args,code);
 return {matches:matchScan(rows,code,module).slice(0,10)};
}));
// Collaboration reuses strict attachment scope, live session checks and the account lock.
const collaborationWrites=createLimiter({limit:30,windowMs:600000});
app.get('/api/:module/records/:id/collaboration',async(req,res)=>attachmentResponse(req,res,async()=>{const scope=await attachmentRecord(req);const record=await db.prepare('SELECT id,module,assigned_to,archived_at,version FROM records WHERE id=? AND module=?').get(scope.id,scope.module);return collaboration(db,record,req.user)}));
app.post('/api/:module/records/:id/collaboration',attachmentLimit(collaborationWrites),async(req,res)=>attachmentResponse(req,res,async()=>{const scope=await attachmentRecord(req,true);const record=await db.prepare('SELECT id,module,assigned_to,archived_at,version FROM records WHERE id=? AND module=?').get(scope.id,scope.module);return addCollaboration(db,record,req.user,req.body)}));
app.get('/api/:module/records/:id/attachments',async(req,res)=>attachmentResponse(req,res,async()=>{
 const row=await attachmentRecord(req);
 const files=await db.prepare('SELECT id,file_name,mime,byte_size,uploader_id,created_at FROM record_attachments WHERE record_id=? ORDER BY created_at DESC,id').all(row.id);
 return {files:files.map(publicAttachment),canWrite:!row.archived_at,maxBytes:maxAttachmentBytes,maxFiles:maxAttachmentsPerRecord};
}));
app.post('/api/:module/records/:id/attachments',attachmentLimit(attachmentUploads),attachmentJson,async(req,res)=>attachmentResponse(req,res,async()=>{
 const row=await attachmentRecord(req,true),f=validateAttachment(req.body);
 const prior=await db.prepare('SELECT id,file_name,mime,byte_size,uploader_id,created_at FROM record_attachments WHERE record_id=? AND digest=?').get(row.id,f.digest);
 if(prior)return {file:publicAttachment(prior),duplicate:true};
 const count=Number((await db.prepare('SELECT count(*) AS n FROM record_attachments WHERE record_id=?').get(row.id)).n);
 if(count>=maxAttachmentsPerRecord)throw accountError(409,'Attachment limit reached');
 const total=Number((await db.prepare('SELECT COALESCE(sum(byte_size),0) AS n FROM record_attachments').get()).n);
 if(total+f.bytes>maxAttachmentStorage)throw accountError(409,'Attachment storage limit reached');
 const now=Date.now();
 await db.prepare('INSERT INTO record_attachments(id,record_id,uploader_id,file_name,mime,byte_size,digest,content_base64,created_at) VALUES(?,?,?,?,?,?,?,?,?)').run(f.id,row.id,req.user.id,f.name,f.mime,f.bytes,f.digest,f.content,now);
 await appendAudit(db,{module:row.module,recordId:row.id,actorId:req.user.id,action:'attachment added',kind:'record',details:{}});
 return {file:publicAttachment({id:f.id,file_name:f.name,mime:f.mime,byte_size:f.bytes,uploader_id:req.user.id,created_at:now}),duplicate:false};
}));
app.get('/api/:module/records/:id/attachments/:attachmentId',attachmentLimit(attachmentDownloads),async(req,res)=>attachmentResponse(req,res,async()=>{
 const row=await attachmentRecord(req);if(!validAttachmentId(req.params.attachmentId))throw accountError(404,'Attachment not found');
 const f=await db.prepare('SELECT * FROM record_attachments WHERE record_id=? AND id=?').get(row.id,req.params.attachmentId);
 if(!f)throw accountError(404,'Attachment not found');return {...publicAttachment(f),content:verifyStoredAttachment(f)};
}));
app.delete('/api/:module/records/:id/attachments/:attachmentId',async(req,res)=>attachmentResponse(req,res,async()=>{
 const row=await attachmentRecord(req,true);if(!validAttachmentId(req.params.attachmentId))throw accountError(404,'Attachment not found');
 const f=await db.prepare('SELECT id,uploader_id FROM record_attachments WHERE record_id=? AND id=?').get(row.id,req.params.attachmentId);
 if(!f)throw accountError(404,'Attachment not found');if(!canRemoveAttachment(req.user,row,f))throw accountError(403,'Only the uploader or a manager can remove this attachment');
 await db.prepare('DELETE FROM record_attachments WHERE record_id=? AND id=?').run(row.id,f.id);
 await appendAudit(db,{module:row.module,recordId:row.id,actorId:req.user.id,action:'attachment removed',kind:'record',details:{}});return {removed:true};
}));

// Manager/admin-only reports use a bounded active-record snapshot and no raw payload in the response.
app.get('/api/:module/analytics',async(req,res)=>{if(req.user.role==='employee')return fail(res,403,'Manager access required');return dashboardResponse(req,res,async()=>{const query=reportQuery(req.query),module=req.params.module;const rows=await db.prepare('SELECT id,external_key,name,status,assigned_to,payload,created_at,archived_at,version FROM records WHERE module=? AND archived_at IS NULL ORDER BY id DESC LIMIT ?').all(module,reportLimit+1);res.set('Cache-Control','no-store');return buildReport(module,rows,query,kabulDay())})});
const bulkLimit=createLimiter({limit:20,windowMs:600000});
app.post('/api/:module/bulk-assignment',attachmentLimit(bulkLimit),async(req,res)=>{if(req.user.role==='employee')return fail(res,403,'Manager access required');return dashboardResponse(req,res,async()=>{const {records,userId}=bulkAssignmentInput(req.body),module=req.params.module;if(userId!==null&&!await eligibleAssignee(userId,module))throw accountError(404,'Active employee not found in this workspace');const selected=[];for(const input of records){const row=await db.prepare('SELECT id,version,assigned_to,archived_at FROM records WHERE id=? AND module=?').get(input.id,module);if(!row||row.archived_at||Number(row.version)!==input.version)throw accountError(409,'Selection changed. Reload records before continuing.');selected.push(row)}let changed=0;for(const row of selected){if(String(row.assigned_to??'')===String(userId??''))continue;const result=await db.prepare('UPDATE records SET assigned_to=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND module=? AND version=? AND archived_at IS NULL').run(userId,row.id,module,row.version);if(!result.changes)throw accountError(409,'Selection changed. Reload records before continuing.');await appendAudit(db,{module,recordId:row.id,actorId:req.user.id,action:userId===null?'unassigned':'assigned',kind:'assignment',details:{changes:[diff('Assignee ID',row.assigned_to==null?null:String(row.assigned_to),userId===null?null:String(userId))]}});changed++}return {ok:true,changed,unchanged:selected.length-changed}})});
app.get('/api/:module/dashboard',async(req,res)=>dashboardResponse(req,res,async()=>{
 const module=req.params.module,day=kabulDay(),staff=req.user.role==='employee'?null:await db.prepare('SELECT id,name,role,module,active FROM users WHERE module=?').all(module);
 return {day,...dashboardSummary(module,await dashboardRows(module,req.user),staff,day)};
}));
app.get('/api/:module/dashboard-records',async(req,res)=>{
 const module=req.params.module,metric=String(req.query.metric||'all');
 if(!dashboardFilters.includes(metric))return fail(res,400,'Invalid dashboard filter');
 return dashboardResponse(req,res,async()=>{
  const day=kabulDay(),query={...req.query,archive:'active',assignment:req.user.role==='employee'?'mine':'all'};
  let selection;try{selection=recordFilters(module,query,req.user)}catch(e){throw accountError(e.httpStatus||400,e.message)}
  const page=Math.min(1000,Math.max(1,Number.parseInt(req.query.page,10)||1)),offset=(page-1)*20,fast=metricSql(module,metric);
  let total,rows;
  if(fast){const where=selection.where+' AND '+fast.where,args=[...selection.args,...fast.args];total=Number((await db.prepare('SELECT count(*) count FROM records WHERE '+where).get(...args)).count);rows=await db.prepare('SELECT * FROM records WHERE '+where+' ORDER BY updated_at DESC,id DESC LIMIT 20 OFFSET ?').all(...args,offset)}
  else{const stmt=db.prepare('SELECT * FROM records WHERE '+selection.where+' ORDER BY updated_at DESC,id DESC LIMIT ? OFFSET ?');const result=await scanPage((size,start)=>stmt.all(...selection.args,size,start),batch=>batch.filter(row=>classify(module,row,day)[metric]),offset,{aborted:()=>res.destroyed});total=result.total;rows=result.records}
  return {day,metric,total,page,records:rows.map(row=>recordView(row,module,req.user))};
 });
});

app.get('/api/:module/activity',async(req,res)=>activity(req,res,req.params.module));
app.get('/api/:module/summary',async(req,res)=>dashboardResponse(req,res,()=>workspaceSummary(req.params.module,req.user)));
// Mobile-only extended search/filter/sort. Existing web endpoints remain unchanged.
app.get('/api/:module/mobile-calendar',async(req,res)=>{
 const module=req.params.module;let q;try{q=calendarQuery(module,req.query,req.user)}catch(e){return fail(res,e.httpStatus||400,e.message)}
 return dashboardResponse(req,res,async()=>{const rows=await db.prepare('SELECT status,payload,assigned_to,archived_at FROM records WHERE '+q.where).all(...q.args);res.set('Cache-Control','no-store');return monthSchedule(module,rows,q.month,kabulDay())});
});

app.get('/api/:module/mobile-records',async(req,res)=>{
 const module=req.params.module;let q;
 try{q=mobileRecordQuery(module,req.query,req.user)}catch(e){return fail(res,e.httpStatus||400,e.message)}
 return dashboardResponse(req,res,async()=>{
 const day=kabulDay(),offset=(q.page-1)*20;
 let total,rows;
 if(q.scan){
  const stmt=db.prepare('SELECT * FROM records WHERE '+q.where+' ORDER BY '+q.order+' LIMIT ? OFFSET ?');const result=await scanPage((size,start)=>stmt.all(...q.args,size,start),batch=>filterMobileRows(module,batch,q,day,req.user),offset,{aborted:()=>res.destroyed});total=result.total;rows=result.records;
 }else{
  total=Number((await db.prepare('SELECT count(*) count FROM records WHERE '+q.where).get(...q.args)).count);
  rows=await db.prepare('SELECT * FROM records WHERE '+q.where+' ORDER BY '+q.order+' LIMIT 20 OFFSET ?').all(...q.args,offset);
 }
 return {records:rows.map(r=>recordView(r,module,req.user)),total,page:q.page,pageSize:20,day};
 });
});

app.get('/api/:module/records',async(req,res)=>{
 let selection,order;try{selection=recordFilters(req.params.module,req.query,req.user);order=recordOrder(req.params.module,req.query.sort,req.user)}catch(e){return fail(res,e.httpStatus||400,e.message)}
 return dashboardResponse(req,res,async()=>{
 const {where,args}=selection,page=Math.min(1000,Math.max(1,Number.parseInt(req.query.page,10)||1));
 const total=Number((await db.prepare('SELECT count(*) count FROM records WHERE '+where).get(...args)).count);
 const records=(await db.prepare('SELECT * FROM records WHERE '+where+' ORDER BY '+order+' LIMIT 20 OFFSET ?').all(...args,(page-1)*20)).map(r=>recordView(r,req.params.module,req.user));
 return {records,total,page};
 });
});
app.get('/api/:module/records/:id',async(req,res)=>{
 if(!validId(req.params.id))return fail(res,404,'Record not found');
 try{const result=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  const row=await db.prepare('SELECT * FROM records WHERE id=? AND module=?').get(req.params.id,req.params.module);
  if(!row||(row.archived_at&&req.user.role==='employee'))throw accountError(404,'Record not found');
  const restricted=req.user.role==='employee'&&String(row.assigned_to)!==String(req.user.id);
  const history=restricted?{events:[],total:0}:await auditPage(req.params.module,req.user,{},row.id);
  return {...recordView(row,req.params.module,req.user),history:history.events,historyTotal:history.total,historyRestricted:restricted};
 });res.set('Cache-Control','no-store').json(result)}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
});
app.get('/api/:module/records/:id/history',async(req,res)=>{
 if(!validId(req.params.id))return fail(res,404,'Record not found');
 try{const result=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  const row=await db.prepare('SELECT id,assigned_to,archived_at FROM records WHERE id=? AND module=?').get(req.params.id,req.params.module);
  if(!row||(row.archived_at&&req.user.role==='employee'))throw accountError(404,'Record not found');
  if(req.user.role==='employee'&&String(row.assigned_to)!==String(req.user.id))throw accountError(403,'History is available only for your assigned records');
  return auditPage(req.params.module,req.user,{page:req.query.page,kind:req.query.kind,from:req.query.from,to:req.query.to},row.id);
 });res.set('Cache-Control','no-store').json(result)}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
});
app.post('/api/:module/records',async(req,res)=>{
 const module=req.params.module;let row;
 if(req.user.role==='employee')return fail(res,403,'Only managers or admins can create records');
 try{row=validateRow(module,req.body||{})}catch(e){return fail(res,400,e.message)}
 if(await serialExists(module,row.payload))return fail(res,409,'Inventory serial number already exists');
 let assigned=null;
 const value=req.body?.assigned_to;
 if(value!==undefined&&value!==null&&value!==''){
  if(!validId(value))return fail(res,400,'Invalid employee ID');
  const employee=await db.prepare("SELECT id FROM users WHERE id=? AND module=? AND active=1 AND role='employee'").get(value,module);
  if(!employee)return fail(res,404,'Active employee not found in this workspace');assigned=employee.id;
 }
 try{
  const id=await db.transaction(async()=>{
   await lockAccounts();await verifySession(req);
   if(assigned!=null&&!await eligibleAssignee(assigned,module))throw accountError(409,'Employee is no longer eligible; choose another assignee');
   const result=await db.prepare('INSERT INTO records(module,external_key,name,payload,status,assigned_to) VALUES(?,?,?,?,?,?)').run(module,row.external_key,row.name,JSON.stringify(row.payload),row.status,assigned);
   const notificationOperationId=randomUUID();
   await appendAudit(db,{module,recordId:result.lastInsertRowid,actorId:req.user.id,action:'created',kind:'record',details:{notificationOperationId,changes:recordChanges(module,null,row)}});
   if(assigned!=null)await appendAudit(db,{module,recordId:result.lastInsertRowid,actorId:req.user.id,action:'assigned',kind:'assignment',details:{notificationOperationId,changes:[diff('Assignee ID',null,String(assigned))]}});
   return Number(result.lastInsertRowid);
  });
  res.status(201).json({id,version:1});
 }catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);if(duplicate(e))return fail(res,409,conflictMessage(e));throw e}
});
function checkVersion(req,res,current){
 if(!Number.isInteger(req.body?.version)||req.body.version<1){fail(res,428,'Record version required. Reload the web app or install the updated mobile app.');return false}
 if(req.body.version!==Number(current.version)){res.status(409).json({error:'Record changed since you opened it. Review the latest record before saving.',code:'VERSION_CONFLICT',latest:recordView(current,req.params.module,req.user)});return false}
 return true;
}
async function stale(req,res){
 const row=await db.prepare('SELECT * FROM records WHERE id=? AND module=?').get(req.params.id,req.params.module);
 if(!row||(row.archived_at&&req.user.role==='employee'))return fail(res,404,'Record not found');
 if(req.user.role==='employee'&&String(row.assigned_to)!==String(req.user.id))return fail(res,403,'Assignment changed; return to My work');
 return res.status(409).json({error:'Record changed since you opened it. Review the latest record before saving.',code:'VERSION_CONFLICT',latest:recordView(row,req.params.module,req.user)});
}
app.patch('/api/:module/records/:id',async(req,res)=>{
 if(!validId(req.params.id))return fail(res,404,'Record not found');
 const module=req.params.module, current=await db.prepare('SELECT * FROM records WHERE id=? AND module=?').get(req.params.id,module);
 if(!current)return fail(res,404,'Record not found');
 if(req.user.role==='employee'&&String(current.assigned_to)!==String(req.user.id))return fail(res,403,'Only assigned records can be updated');
 if(current.archived_at)return fail(res,409,'Restore this record before editing');
 if(!checkVersion(req,res,current))return;
 if(req.user.role==='employee'){
  if(!req.body||Object.keys(req.body).some(key=>!['status','version','field_note'].includes(key))||(!Object.hasOwn(req.body,'status')&&!Object.hasOwn(req.body,'field_note')))return fail(res,403,'Employees may update status and field note only');
  const requested=req.body.status??current.status;
  if(requested!==current.status&&!statusChoices(module,current.status,req.user.role).includes(requested))return fail(res,400,'Choose the next status in the workflow');
  if(requested===current.status&&(!Object.hasOwn(req.body,'field_note')||typeof req.body.field_note==='string'&&req.body.field_note.trim()===String(JSON.parse(current.payload).field_note??'').trim()))return fail(res,400,'Choose a new status or change the field note');
 }
 if(Object.hasOwn(req.body||{},'field_note')&&(typeof req.body.field_note!=='string'||req.body.field_note.length>1000))return fail(res,400,'Field note must contain at most 1000 characters');
 const nextStatus=req.body?.status??current.status;
 const reason=String(req.body?.reason||'').trim().slice(0,500);
 if(nextStatus!==current.status&&!statusChoices(module,current.status,req.user.role).includes(nextStatus))return fail(res,400,'Invalid status transition');
 if(nextStatus!==current.status&&requiresReason(module,current.status,nextStatus)&&!reason)return fail(res,400,'A reason is required to move a record back or recover it');
 if(req.body?.external_key!==undefined&&req.body.external_key!==current.external_key)return fail(res,400,'External ID cannot be changed');
 let row;try{row=validateRow(module,{...JSON.parse(current.payload),...req.body,external_key:current.external_key,name:req.body?.name??current.name,status:req.body?.status??current.status},{legacyStatusOnly:req.user.role==='employee'})}catch(e){return fail(res,400,e.message)}
 if(await serialExists(module,row.payload,current.id))return fail(res,409,'Inventory serial number already exists');
 let assigned=current.assigned_to;
 if(req.user.role!=='employee'&&Object.hasOwn(req.body,'assigned_to')){
  const value=req.body.assigned_to;
  if(value===''||value===null)assigned=null;
  else if(String(value)!==String(current.assigned_to)){
   if(!validId(value))return fail(res,400,'Invalid employee ID');
   const employee=await db.prepare("SELECT id FROM users WHERE id=? AND module=? AND active=1 AND role='employee'").get(value,module);
   if(!employee)return fail(res,404,'Active employee not found in this workspace');assigned=employee.id;
  }
 }
 let changed;try{changed=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  if(assigned!=null&&!await eligibleAssignee(assigned,module))throw accountError(409,'Assignee is no longer eligible; reload this record');
  const result=await db.prepare('UPDATE records SET name=?,payload=?,status=?,assigned_to=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND module=? AND version=? AND archived_at IS NULL'+(req.user.role==='employee'?' AND assigned_to=?':'')).run(row.name,JSON.stringify(row.payload),row.status,assigned,current.id,module,req.body.version,...(req.user.role==='employee'?[req.user.id]:[]));
  if(!result.changes)return false;
  const notificationOperationId=randomUUID();
  await appendAudit(db,{module,recordId:current.id,actorId:req.user.id,action:nextStatus===current.status?'updated':'status: '+current.status+' → '+nextStatus+(reason?' — '+reason:''),kind:nextStatus===current.status?'record':'status',details:{notificationOperationId,changes:recordChanges(module,current,row),reasonRecorded:!!reason}});
  if((JSON.parse(current.payload).field_note||'')!==(row.payload.field_note||''))await appendAudit(db,{module,recordId:current.id,actorId:req.user.id,action:'field note updated',kind:'record',details:{notificationOperationId,changes:[{field:'Field note',private:true}]}});
  if(String(assigned)!==String(current.assigned_to))await appendAudit(db,{module,recordId:current.id,actorId:req.user.id,action:assigned==null?'unassigned':'assigned',kind:'assignment',details:{notificationOperationId,changes:[diff('Assignee ID',current.assigned_to==null?null:String(current.assigned_to),assigned==null?null:String(assigned))]}});
  return true;
 });
 }catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);if(duplicate(e))return fail(res,409,conflictMessage(e));throw e}
 if(!changed)return stale(req,res);
 res.json({ok:true,version:Number(current.version)+1});
});
app.patch('/api/:module/records/:id/assign',async(req,res)=>{
 if(!validId(req.params.id))return fail(res,404,'Record not found');
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 const target=await db.prepare('SELECT * FROM records WHERE id=? AND module=?').get(req.params.id,req.params.module);
 if(!target)return fail(res,404,'Record not found');
 if(target.archived_at)return fail(res,409,'Restore this record before assigning it');
 if(!checkVersion(req,res,target))return;
 const value=req.body?.userId;
 if(value!==null&&!validId(value))return fail(res,400,'Valid employee ID or null required');
 const user=value===null?null:await db.prepare("SELECT id FROM users WHERE id=? AND module=? AND active=1 AND role='employee'").get(value,req.params.module);
 if(value!==null&&!user)return fail(res,404,'Active employee not found in this workspace');
 let changed;try{changed=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  if(user&&!await eligibleAssignee(user.id,req.params.module))throw accountError(409,'Employee is no longer eligible; choose another assignee');
  const result=await db.prepare('UPDATE records SET assigned_to=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND module=? AND version=? AND archived_at IS NULL').run(user?.id??null,target.id,req.params.module,req.body.version);
  if(!result.changes)return false;
  await appendAudit(db,{module:req.params.module,recordId:target.id,actorId:req.user.id,action:user?'assigned':'unassigned',kind:'assignment',details:{changes:[diff('Assignee ID',target.assigned_to==null?null:String(target.assigned_to),user?String(user.id):null)]}});return true;
 });}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
 if(!changed)return stale(req,res);res.json({ok:true,version:Number(target.version)+1});
});
app.post('/api/:module/records/:id/:action',async(req,res,next)=>{
 const {module,id,action}=req.params;
 if(!['archive','restore'].includes(action))return next();
 if(!validId(id))return fail(res,404,'Record not found');
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 const current=await db.prepare('SELECT * FROM records WHERE id=? AND module=?').get(id,module);
 if(!current)return fail(res,404,'Record not found');
 if(!checkVersion(req,res,current))return;
 const archiving=action==='archive';
 const reason=typeof req.body?.reason==='string'?req.body.reason.trim():'';
 if(archiving&&(!reason||reason.length>500))return fail(res,400,'Archive reason is required (1–500 characters)');
 if(!archiving&&await serialExists(module,JSON.parse(current.payload),current.id))return fail(res,409,'Inventory serial number already exists');
 if(Boolean(current.archived_at)===archiving)return fail(res,409,archiving?'Record is already archived':'Record is already active');
 let changed;try{changed=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  const invalidAssignee=!archiving&&current.assigned_to!=null&&!await eligibleAssignee(current.assigned_to,module);
  const result=await db.prepare('UPDATE records SET archived_at='+(archiving?'CURRENT_TIMESTAMP':'NULL')+(invalidAssignee?',assigned_to=NULL':'')+',version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND module=? AND version=?').run(id,module,req.body.version);
  if(!result.changes)return false;
  await appendAudit(db,{module,recordId:id,actorId:req.user.id,action:archiving?'archived — '+reason:'restored',kind:'archive',details:{changes:[diff('Archived',!archiving,archiving)],reasonRecorded:!!reason}});
  if(invalidAssignee)await appendAudit(db,{module,recordId:id,actorId:req.user.id,action:'unassigned on restore — previous assignee #'+current.assigned_to,kind:'assignment',details:{changes:[diff('Assignee ID',String(current.assigned_to),null)]}});
  return true;
 });}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
 if(!changed)return stale(req,res);res.json({ok:true,version:Number(current.version)+1});
});
async function importPlan(module,csv,actorId){
 const existing=await db.prepare('SELECT id,external_key,name,payload,status,version,archived_at FROM records WHERE module=? ORDER BY id').all(module);
 try{return buildImportPlan(module,csv,existing,actorId)}catch(e){if(e instanceof SyntaxError)throw e;throw accountError(400,e.message)}
}
function importSummary(row){
 const expired=reportExpired(row.created_at,reportDays);
 return {id:Number(row.id),module:row.module,actor:row.actor??null,source_name:row.source_name??null,created_at:row.created_at,
 inserted:Number(row.inserted),updated:Number(row.updated),rejected:Number(row.rejected),
 unchanged:row.unchanged==null?null:Number(row.unchanged),superseded:row.superseded==null?null:Number(row.superseded),
 report_expired:expired,report_available:!expired&&(row.row_report!=null||row.report_available===true||Number(row.report_available)===1),
 status:Number(row.rejected)>0?'completed_with_rejections':'completed'};
}
function importResult(row,replayed=false){
 const summary=importSummary(row);return {...summary,jobId:row.job_key,errors:summary.report_expired?[]:JSON.parse(row.errors),rows:summary.report_expired||row.row_report==null?null:JSON.parse(row.row_report),replayed};
}
const importJob=(key)=>db.prepare('SELECT * FROM imports WHERE job_key=?').get(key);
function matchingJob(row,module,actorId,digest){
 return row.module===module&&String(row.actor_id)===String(actorId)&&row.request_hash===digest;
}
app.post('/api/:module/import/preview',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 return dashboardResponse(req,res,async()=>({...publicPreview(await importPlan(req.params.module,req.body?.csv,req.user.id)),jobId:randomBytes(16).toString('hex')}));
});
app.post('/api/:module/import',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 const module=req.params.module,csv=req.body?.csv,token=req.body?.previewToken,jobId=req.body?.jobId;
 if(typeof token!=='string'||! /^[a-f0-9]{64}$/.test(token)||typeof jobId!=='string'||!/^[a-f0-9]{32}$/.test(jobId))return fail(res,428,'Preview the CSV before confirming import');
 if(typeof csv!=='string'||Buffer.byteLength(csv,'utf8')>500000)return fail(res,400,'CSV required (max 500 KB UTF-8)');
 const source=typeof req.body.sourceName==='string'?req.body.sourceName.replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,200):'';
 const digest=hash(JSON.stringify([module,String(req.user.id),token,csv,source]));
 const checkReplay=async()=>{
  const existing=await importJob(jobId);
  if(!existing)return null;
  if(!matchingJob(existing,module,req.user.id,digest))throw Object.assign(Error('Import job does not match this confirmation. Preview again.'),{httpStatus:409});
  return importResult(existing,true);
 };
 let result;
 try{result=await db.transaction(async()=>{
  await lockAccounts();await verifySession(req);
  const replay=await checkReplay();if(replay)return replay;
  const plan=await importPlan(module,csv,req.user.id);
  if(plan.previewToken!==token){const replay=await checkReplay();if(replay)return replay;throw Object.assign(Error('Data changed since preview. Generate a new preview before confirming.'),{httpStatus:409})}
  if(!plan.changes.length&&plan.counts.unchanged===0)throw Object.assign(Error('No valid rows to import'),{httpStatus:400});
  const errors=plan.rows.filter(r=>r.action==='rejected').map(r=>({line:r.line,message:r.message}));
  // Claim the job in the same transaction BEFORE writing records. A duplicate request
  // waits for the unique key's transaction and returns the original committed report.
  const saved=await db.prepare('INSERT INTO imports(module,actor_id,inserted,updated,rejected,errors,job_key,request_hash,unchanged,superseded,row_report,source_name) VALUES(?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(job_key) DO NOTHING').run(module,req.user.id,plan.counts.inserted,plan.counts.updated,plan.counts.rejected,JSON.stringify(errors),jobId,digest,plan.counts.unchanged,plan.counts.superseded,JSON.stringify(plan.rows),source||null);
  if(!saved.changes){const replay=await checkReplay();if(replay)return replay;throw Object.assign(Error('Import job conflict. Preview again.'),{httpStatus:409})}
  for(const {row,prior,reason} of plan.changes){
   let id;
   if(prior){
    const changed=await db.prepare('UPDATE records SET name=?,payload=?,status=?,version=version+1,updated_at=CURRENT_TIMESTAMP WHERE id=? AND module=? AND version=? AND archived_at IS NULL').run(row.name,JSON.stringify(row.payload),row.status,prior.id,module,prior.version);
    if(!changed.changes)throw Object.assign(Error('A record changed during import. Preview again.'),{httpStatus:409});
    id=prior.id;
   }else{
    const inserted=await db.prepare('INSERT INTO records(module,external_key,name,payload,status) VALUES(?,?,?,?,?)').run(module,row.external_key,row.name,JSON.stringify(row.payload),row.status);id=inserted.lastInsertRowid;
   }
   await appendAudit(db,{module,recordId:id,actorId:req.user.id,action:(prior?'import updated':'import created')+(reason?' — '+reason:''),kind:'import',details:{changes:recordChanges(module,prior,row),jobId:Number(saved.lastInsertRowid),reasonRecorded:!!reason}});
  }
  await appendAudit(db,{module,actorId:req.user.id,action:'import completed — job '+saved.lastInsertRowid,kind:'import',details:{jobId:Number(saved.lastInsertRowid),...plan.counts}});
  return importResult(await db.prepare('SELECT * FROM imports WHERE id=? AND module=?').get(saved.lastInsertRowid,module));
 })}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);if(duplicate(e))return fail(res,409,'A conflicting record was saved during import; preview again');throw e}
 res.json(result);
});
app.get('/api/:module/import/history',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 return dashboardResponse(req,res,async()=>{
 const module=req.params.module,page=Math.min(100000,Math.max(1,Number.parseInt(req.query.page,10)||1));
 const total=Number((await db.prepare('SELECT count(*) count FROM imports WHERE module=?').get(module)).count);
 const rows=await db.prepare('SELECT imports.id,imports.module,imports.inserted,imports.updated,imports.rejected,imports.unchanged,imports.superseded,imports.source_name,imports.created_at,CASE WHEN imports.row_report IS NULL THEN 0 ELSE 1 END AS report_available,users.name AS actor FROM imports JOIN users ON users.id=imports.actor_id WHERE imports.module=? ORDER BY imports.id DESC LIMIT 20 OFFSET ?').all(module,(page-1)*20);
 return {jobs:rows.map(importSummary),total,page,pageSize:20}});
});
async function scopedImport(req){
 if(!/^\d{1,15}$/.test(req.params.id))return null;
 return db.prepare('SELECT imports.*,users.name AS actor FROM imports JOIN users ON users.id=imports.actor_id WHERE imports.id=? AND imports.module=?').get(req.params.id,req.params.module);
}
app.get('/api/:module/import/history/:id',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 return dashboardResponse(req,res,async()=>{
 const row=await scopedImport(req);if(!row)throw accountError(404,'Import job not found');
 // Do not disclose confirmation tokens or request hashes to other managers.
 const {jobId,...result}=importResult(row);return result});
});
app.get('/api/:module/import/history/:id/report',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 let result;try{result=await db.transaction(async()=>{await lockAccounts();await verifySession(req);
 const row=await scopedImport(req);if(!row)throw accountError(404,'Import job not found');
 if(reportExpired(row.created_at,reportDays))throw accountError(410,'The import report retention period has expired.');
 const full=row.row_report!=null;
 const rows=full?JSON.parse(row.row_report):JSON.parse(row.errors).map(e=>({line:e.line,action:'rejected',message:e.message}));
 const header=['report_type','line','external_key','name','action','duplicate','message'];
 const reportType=full?'full_row_report':'legacy_errors_only';
 const csv=[header.join(','),...rows.map(r=>header.map(key=>safeCsvCell(key==='report_type'?reportType:r[key])).join(','))].join('\r\n');
 return {csv,id:row.id,full}})}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
 if(!res.destroyed)res.set('Cache-Control','no-store').set('Content-Type','text/csv; charset=utf-8').set('Content-Disposition','attachment; filename="'+req.params.module+'-import-'+result.id+(result.full?'':'-legacy-errors')+'.csv"').send('\uFEFF'+result.csv);
});
const EXPORT_LIMIT=10000;
function exportSelection(req){
 return {...recordFilters(req.params.module,req.query,req.user),...exportOptions(req.params.module,req.query)};
}
async function exportPeople(module){
 const rows=await db.prepare('SELECT id,name FROM users WHERE module=?').all(module);
 return new Map(rows.map(r=>[String(r.id),r.name]));
}
app.get('/api/:module/export/preview',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 let selection;try{selection=exportSelection(req)}catch(e){return fail(res,e.httpStatus||400,e.message)}
 return dashboardResponse(req,res,async()=>{const {where,args,filters,fields,format,bom}=selection;
 const total=Number((await db.prepare('SELECT count(*) count FROM records WHERE '+where).get(...args)).count);
 const rows=await db.prepare('SELECT * FROM records WHERE '+where+' ORDER BY updated_at DESC,id DESC LIMIT 10').all(...args);
 const people=format==='report'?await exportPeople(req.params.module):new Map();
 const sample=rows.map(r=>{const row=exportRow(r,people);return Object.fromEntries(fields.map(key=>[key,row[key]??'']))});
 res.set('Cache-Control','no-store');return {total,limit:EXPORT_LIMIT,fields,filters,format,bom,sample}});
});
app.get('/api/:module/export/history',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 return dashboardResponse(req,res,async()=>{
 const module=req.params.module,page=Math.min(100000,Math.max(1,Number.parseInt(req.query.page,10)||1));
 const total=Number((await db.prepare("SELECT count(*) count FROM audit WHERE module=? AND action LIKE 'export records — %'").get(module)).count);
 const rows=await db.prepare("SELECT audit.id,audit.action,audit.created_at,users.name AS actor FROM audit JOIN users ON users.id=audit.actor_id WHERE audit.module=? AND audit.action LIKE 'export records — %' ORDER BY audit.id DESC LIMIT 20 OFFSET ?").all(module,(page-1)*20);
 const events=rows.map(row=>{const {action,...event}=row;return {...event,...JSON.parse(action.slice('export records — '.length))}});
 return {events,total,page,pageSize:20}});
});
app.get('/api/:module/export',async(req,res)=>{
 if(req.user.role==='employee')return fail(res,403,'Manager access required');
 let selection;try{selection=exportSelection(req)}catch(e){return fail(res,e.httpStatus||400,e.message)}
 let generated;try{generated=await db.transaction(async()=>{await lockAccounts();await verifySession(req);const {where,args,filters,fields,format,bom}=selection,module=req.params.module;
 const records=await db.prepare('SELECT * FROM records WHERE '+where+' ORDER BY updated_at DESC,id DESC LIMIT ?').all(...args,EXPORT_LIMIT+1);
 if(records.length>EXPORT_LIMIT)throw accountError(413,'Export exceeds 10,000 records. Narrow your filters and try again.');
 const people=format==='report'?await exportPeople(module):new Map();
 const csv=serializeCsv(fields,records.map(r=>exportRow(r,people)),{bom});
 // Audit only generated files, never previews. Store filter metadata, not row contents
 // or potentially sensitive free-text search values.
 const details={count:records.length,format,archive:filters.archive,status:filters.status,assignment:filters.assignment,searchApplied:!!filters.q,bom,columnCount:fields.length};
 await appendAudit(db,{module,actorId:req.user.id,action:'export records — '+JSON.stringify(details),kind:'export',details});return {csv,count:records.length,module,format}})}catch(e){if(e.httpStatus)return fail(res,e.httpStatus,e.message);throw e}
 const date=new Date().toISOString().slice(0,10);
 res.set('Cache-Control','no-store').set('X-Export-Count',String(generated.count)).set('Content-Type','text/csv; charset=utf-8').set('Content-Disposition','attachment; filename="'+generated.module+'-'+generated.format+'-'+date+'.csv"').send(generated.csv);
});
app.use(apiErrorHandler(monitoring));
if(process.env.NODE_ENV!=='test'){
 const server=app.listen(Number(process.env.PORT||4000),'0.0.0.0',()=>monitoring.event('service_started',{revision:revision()}));
 const worker=startPushWorker(db,lockAccounts,monitoring);
 let stopping=false;
 async function shutdown(signal){
  if(stopping)return;stopping=true;monitoring.setDraining();monitoring.event('service_draining',{signal});
  const force=setTimeout(()=>{monitoring.event('shutdown_timeout');server.closeAllConnections();process.exit(1)},25000);force.unref();
  try{await Promise.all([new Promise((resolve,reject)=>server.close(error=>error?reject(error):resolve())),worker?.stop()]);await db.close();monitoring.event('service_stopped');clearTimeout(force);process.exitCode=0}
  catch(error){monitoring.event('shutdown_failed',{code:safeErrorCode(error)});process.exit(1)}
 }
 process.once('SIGTERM',()=>shutdown('SIGTERM'));process.once('SIGINT',()=>shutdown('SIGINT'));
}
export default app;
