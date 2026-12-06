import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const root='https://hpl-review.onrender.com';
const checks=[],check=(key,pass)=>checks.push({key,pass:!!pass});
async function request(path,options={}){return fetch(root+path,{...options,redirect:'error',signal:AbortSignal.timeout(25000)})}
try{
 const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const wait=process.argv.includes('--wait'),attempts=wait?8:1;
 let health,body;
 for(let i=0;i<attempts;i++){
  try{health=await request('/api/health');body=await health.json();if(health.ok&&body.ok===true&&body.revision===revision)break}catch{health=null;body=null}
  if(i+1<attempts)await delay(10000);
 }
 if(!health||!body||!health.ok||body.revision!==revision||body.ok!==true)throw Error('Candidate not live');
 check('database_health',health.status===200&&body.ok===true);
 check('deployed_revision',body.revision===revision);
 check('health_privacy',Object.keys(body).sort().join(',')==='ok,revision'&&health.headers.get('cache-control')==='no-store');
 check('request_correlation',/^[a-f0-9-]{36}$/.test(health.headers.get('x-request-id')||''));
 const live=await request('/api/live'),liveBody=await live.json();check('liveness',live.status===200&&liveBody.ok===true&&liveBody.revision===revision);
 for(const path of ['/api/me','/api/organization','/api/pilot/feedback','/api/admin/diagnostics','/api/admin/release-readiness','/api/admin/maintenance','/api/admin/data-governance','/api/users','/api/users/directory','/api/support/analytics','/api/support/import/history','/api/support/export/history','/api/support/records/1/collaboration','/api/support/records/1/attachments']){const r=await request(path);check('anonymous_denied:'+path,r.status===401&&r.headers.get('cache-control')==='no-store');await r.body?.cancel()}
 const denied=await request('/api/health',{headers:{Origin:'https://invalid-origin.example'}});check('cors_denied',denied.status===403&&!denied.headers.has('access-control-allow-origin'));await denied.body?.cancel();
 console.log(JSON.stringify({target:'review',revision,checks,ok:checks.every(c=>c.pass)},null,2));
 if(checks.some(c=>!c.pass))process.exitCode=1;
}catch{console.error('Review smoke test could not finish. Check connectivity and deployed revision. No live data was changed.');process.exitCode=1}
