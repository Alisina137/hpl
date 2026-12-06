import {execFileSync} from 'node:child_process';
const root='https://hpl-review.onrender.com';
const checks=[];
const check=(key,pass)=>checks.push({key,pass});
async function request(path,options={}){return fetch(root+path,{...options,redirect:'error',signal:AbortSignal.timeout(90000)})}
try{
 const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const health=await request('/api/health'),body=await health.json();
 check('database_health',health.status===200&&body.ok===true);
 check('deployed_revision',body.revision===revision);
 check('health_privacy',Object.keys(body).every(k=>['ok','revision'].includes(k))&&health.headers.get('cache-control')==='no-store');
 check('request_correlation',/^[a-f0-9-]{36}$/.test(health.headers.get('x-request-id')||''));
 const live=await request('/api/live');check('liveness',live.status===200&&(await live.json()).ok===true);
 for(const path of ['/api/me','/api/organization','/api/pilot/feedback','/api/admin/diagnostics','/api/admin/release-readiness','/api/admin/maintenance','/api/admin/data-governance','/api/support/analytics']){const r=await request(path);check('anonymous_denied:'+path,r.status===401);await r.body?.cancel()}
 const denied=await request('/api/health',{headers:{Origin:'https://invalid-origin.example'}});check('cors_denied',denied.status===403&&!denied.headers.has('access-control-allow-origin'));await denied.body?.cancel();
 console.log(JSON.stringify({target:'review',revision,checks,ok:checks.every(c=>c.pass)},null,2));
 if(checks.some(c=>!c.pass))process.exitCode=1;
}catch{console.error('Review smoke test could not finish. Check connectivity and deployed revision. No live data was changed.');process.exitCode=1}
