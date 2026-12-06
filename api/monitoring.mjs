import {randomUUID} from 'node:crypto';
import {performance} from 'node:perf_hooks';
const methods=new Set(['GET','POST','PATCH','DELETE','OPTIONS','HEAD','PUT']);
function category(path){
 const p=String(path||'').split('/').filter(Boolean);
 if(p[0]!=='api')return 'other';
 if(['health','live'].includes(p[1]))return 'health';
 if(['login','logout','change-password'].includes(p[1]))return 'auth';
 if(p[1]==='me')return ['notifications','push'].includes(p[2])?'notifications':p[2]==='onboarding'?'organization':'account';
 if(p[1]==='users')return 'accounts';
 if(p[1]==='admin')return 'diagnostics';
 if(['organization','pilot'].includes(p[1]))return 'organization';
 if(['overview','mobile-dashboard','account-activity','modules'].includes(p[1]))return 'overview';
 if(!['operations','logistics','recruitment','inventory','support'].includes(p[1]))return 'other';
 if(p[2]==='records'&&p[4]==='attachments')return 'attachments';
 if(['import','export'].includes(p[2]))return 'transfers';
 if(p[2]==='analytics')return 'analytics';
 if(p[2]==='bulk-assignment')return 'records';
 if(p[2]==='records'&&p[4]==='collaboration')return 'activity';
 if(p[2]==='activity'||p[2]==='records'&&p[4]==='history')return 'activity';
 if(['records','mobile-records','scan-lookup','mobile-calendar','dashboard-records','summary','dashboard'].includes(p[2]))return 'records';
 return 'other';
}
const unavailableCodes=new Set(['ECONNREFUSED','ECONNRESET','ETIMEDOUT','EPIPE','ENETUNREACH','EHOSTUNREACH','ENOTFOUND','EAI_AGAIN','57P01','57P02','57P03','53300','08000','08001','08003','08004','08006','08007','55P03','57014']);
export function safeErrorCode(error){const code=String(error?.code||'');return unavailableCodes.has(code)||/^[0-9A-Z]{5}$/.test(code)||/^SQLITE_[A-Z_]{2,30}$/.test(code)?code:'UNKNOWN'}
export const isDatabaseUnavailable=error=>unavailableCodes.has(safeErrorCode(error));
export function createMonitoring({now=Date.now,monotonic=()=>performance.now(),write=e=>console.log(JSON.stringify(e))}={}){
 const started=now(),groups={},status={success:0,clientError:0,serverError:0,aborted:0},latency={under100:0,under500:0,under2000:0,over2000:0};
 let active=0,total=0,slow=0,draining=false,lastFailure=null,lastLog=-Infinity,suppressed=0;
 const push={enabled:false,running:false,cycles:0,failedCycles:0,deviceFailures:0,receiptFailures:0,invalidDevices:0,accepted:0,lastStartedAt:null,lastFinishedAt:null};
 function event(type,fields={}){try{write({event:type,at:new Date(now()).toISOString(),...fields})}catch{}}
 function request(req,res,next){
  const id=randomUUID(),group=category(req.path),method=methods.has(req.method)?req.method:'OTHER',start=monotonic();active++;req.requestId=id;res.setHeader('X-Request-ID',id);
  let complete=false;
  function end(aborted){
   if(complete)return;complete=true;active--;total++;
   const duration=Math.max(0,Math.round(monotonic()-start)),code=aborted?0:res.statusCode,cat=aborted?'aborted':code>=500?'serverError':code>=400?'clientError':'success';
   status[cat]++;latency[duration<100?'under100':duration<500?'under500':duration<2000?'under2000':'over2000']++;
   const g=groups[group]??={count:0,errors:0,slow:0};g.count++;if(code>=500)g.errors++;if(duration>=2000){slow++;g.slow++}
   if(aborted||code>=500)lastFailure={requestId:id,category:group,status:code,at:now()};
   if(aborted||code>=500||duration>=2000){if(now()-lastLog>=1000){event('request_anomaly',{requestId:id,category:group,method,status:code,durationMs:duration,aborted,suppressed});lastLog=now();suppressed=0}else suppressed++}
  }
  res.once('finish',()=>end(false));res.once('close',()=>end(!res.writableFinished));next();
 }
 return {request,event,push,setDraining:()=>{draining=true},isDraining:()=>draining,snapshot:()=>({uptimeSeconds:Math.max(0,Math.floor((now()-started)/1000)),draining,requests:{total,active,slow,status:{...status},latency:{...latency},groups:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,{...v}]))},lastFailure,push:{...push},memoryMiB:Math.round(process.memoryUsage().rss/1048576)})};
}
export function createReadiness(check,{now=Date.now,ttlMs=10000,timeoutMs=5000}={}){
 let inflight=null,cached=null;
 return async function readiness(){
  if(cached&&now()-cached.checkedAt<ttlMs)return cached;
  if(inflight)return inflight;
  let timer;
  const operation=Promise.resolve().then(check).then(()=>true,()=>false);
  const deadline=new Promise(resolve=>{timer=setTimeout(()=>resolve(false),timeoutMs)});
  const own=Promise.race([operation,deadline]).then(ok=>{clearTimeout(timer);cached={ok,checkedAt:now()};return cached});
  inflight=own;
  // Keep a timed-out probe single-flight until the underlying operation settles.
  Promise.all([operation,own]).then(()=>{if(inflight===own)inflight=null});
  return own;
 };
}
