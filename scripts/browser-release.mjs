import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {chromium} from 'playwright';
import {modules} from '../api/modules.mjs';
import {tr} from '../mobile/localization.js';
const dir=mkdtempSync(join(tmpdir(),'fieldops-release-ui-')),children=[];
let browser;
async function port(){const s=createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;await new Promise(r=>s.close(r));return p}
const apiPort=await port(),webPort=await port(),base='http://127.0.0.1:'+apiPort+'/api',origin='http://127.0.0.1:'+webPort;
const env={...process.env,NODE_ENV:'development',SEED_DEMO:'true',DEMO_PASSWORD:'DemoPass2026!',DB_PATH:join(dir,'fixture.sqlite'),PORT:String(apiPort),FIELDOPS_API_PROXY:'http://127.0.0.1:'+apiPort,FIELDOPS_ALLOWED_ORIGINS:origin,VITE_API_URL:'',FIELDOPS_REPORT_RETENTION_DAYS:'0',SOURCE_COMMIT:'abcdef0123456789abcdef0123456789abcdef01'};
delete env.DATABASE_URL;delete env.FIELDOPS_REAL_PG_TEST_URL;
let logs='';
function start(args){const child=spawn(process.execPath,args,{env,stdio:['ignore','pipe','pipe']});children.push(child);for(const stream of [child.stdout,child.stderr])stream.on('data',x=>{logs=(logs+x).slice(-5000)});return child}
async function ready(url,child){for(let j=0;j<150;j++){if(child.exitCode!==null)throw Error('Local server exited: '+logs);try{if((await fetch(url)).ok)return}catch{}await new Promise(r=>setTimeout(r,100))}throw Error('Local server failed: '+logs)}
async function request(path,token,method='GET',body,expected=200){
 const r=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 assert.equal(r.status,expected,method+' '+path);
 return r.json();
}
try{
 const api=start(['api/server.mjs']);await ready(base+'/health',api);
 assert.equal((await request('/health')).revision,'abcdef0123456789abcdef0123456789abcdef01');
 const web=start(['node_modules/vite/bin/vite.js','--config','web/vite.config.js','--port',String(webPort),'--strictPort']);await ready(origin,web);
 assert.equal((await (await fetch(origin+'/api/health')).json()).revision,'abcdef0123456789abcdef0123456789abcdef01');
 const password='DemoPass2026!',temp='Fixture-Temporary-2026!',permanent='Fixture-Permanent-2026!';
 const admin=(await request('/login',null,'POST',{email:'admin@demo.local',password})).token;
 const manager=await request('/users',admin,'POST',{name:'Release Fixture Manager',email:'release-manager@example.test',password:temp,role:'manager',module:'operations'},201);
 const worker=(await request('/users',admin)).find(x=>x.email==='operations@demo.local');
 assert.ok(worker);
 const created=await request('/operations/records',admin,'POST',{external_key:'RELEASE-OPS-001',name:'Release fixture inspection',location:'Kabul',description:'Fictitious local fixture',planned_date:'2026-12-05',contact:'+93 700 000 000',assigned_to:worker.id},201);
 // Verify downloadable CSVs against real isolated backend, then re-preview each.
 for(const module of Object.keys(modules)){
  const csv=readFileSync(new URL('../demo/samples/'+module+'.csv',import.meta.url),'utf8');
  const preview=await request('/'+module+'/import/preview',admin,'POST',{csv});
  assert.deepEqual(preview.counts,{inserted:2,updated:0,unchanged:0,rejected:1,superseded:1});
  await request('/'+module+'/import',admin,'POST',{csv,jobId:preview.jobId,previewToken:preview.previewToken,sourceName:'release-fixture.csv'});
  const repeat=await request('/'+module+'/import/preview',admin,'POST',{csv});
  assert.deepEqual(repeat.counts,{inserted:0,updated:0,unchanged:2,rejected:1,superseded:1});
 }
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 let offline=false;
 await context.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==origin)return route.abort();if(offline&&url.pathname.startsWith('/api/'))return route.abort();return route.continue()});
 const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 async function login(email,secret,lang,field=''){
  await page.locator('#login-email').waitFor();await page.locator('#login-language').selectOption(lang);await page.locator('#login-field').selectOption(field);
  await page.locator('#login-email').fill(email);await page.locator('#login-password').fill(secret);await page.locator('.login-card form button.primary').click();
 }
 async function shell(lang){await page.locator('.shell').waitFor();assert.equal(await page.locator('.shell').getAttribute('dir'),lang==='en'?'ltr':'rtl');assert.equal(await page.locator('.topright select').inputValue(),lang)}
 async function logout(){await page.locator('.sidebar .logout').click();await page.locator('#login-email').waitFor()}
 await page.goto(origin);
 await login('admin@demo.local',password,'en');await shell('en');
 for(const lang of ['en','fa','ps']){
  if(lang!=='en')await page.locator('.topright select').selectOption(lang);
  await page.waitForFunction(expected=>document.querySelector('.shell')?.getAttribute('lang')===expected,lang);await shell(lang);
  await page.reload();await shell(lang);
 }
 await logout();
 // Real account creation/first-password gate and manager scope.
 await login('release-manager@example.test',temp,'fa','operations');
 await page.locator('#old-password').waitFor();await page.locator('#old-password').fill(temp);await page.locator('#new-password').fill(permanent);await page.locator('#confirm-password').fill(permanent);await page.locator('.login-card form button.primary').click();await shell('fa');
 for(const lang of ['en','fa','ps']){
  await page.locator('.topright select').selectOption(lang);await page.waitForFunction(expected=>document.querySelector('.shell')?.getAttribute('lang')===expected,lang);await shell(lang);
  assert.equal(await page.locator('#workspace-navigation nav button').count(),1);
 }
 await logout();
 // Real employee login, scoped list, edit and manager-visible state. All three UI locales.
 for(const [lang,status] of [['en','Assigned'],['fa','In progress'],['ps','Completed']]){
  await login('operations@demo.local',password,lang,'operations');await shell(lang);
  const row=page.locator('tbody tr').filter({hasText:'RELEASE-OPS-001'});await row.waitFor();
  await row.getByRole('button',{name:tr(lang,'Edit')+' Release fixture inspection',exact:true}).click();
  const modal=page.locator('form.modal');await modal.waitFor();await modal.locator('select').selectOption(status);
  await modal.locator('textarea').fill('Fictitious field note '+lang);await modal.locator('button.primary').click();
  await page.locator('.detail-modal').waitFor();assert.ok((await page.locator('.detail-banner').innerText()).includes(tr(lang,status)));
  await page.locator('.detail-modal .modalhead button').click();
  const saved=await request('/operations/records/'+created.id,admin);assert.equal(saved.status,status);assert.equal(saved.payload.field_note,'Fictitious field note '+lang);
  if(lang==='ps'){
   // Simulated request failure preserves session, retry restores the same authenticated view.
   const token=await page.evaluate(()=>sessionStorage.getItem('token'));offline=true;await page.reload();await page.locator('.session-recovery').waitFor();
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('token')),token);
   offline=false;await page.locator('.session-recovery button.primary').click();await shell(lang);
   await request('/support/records',token,'GET',undefined,403);
  }
  await logout();
 }
 // Final cross-feature access/contract acceptance, using only local synthetic fixtures.
 const employeeToken=(await request('/login',null,'POST',{email:'operations@demo.local',password,field:'operations'})).token;
 for(const path of ['/users','/users/directory','/admin/release-readiness','/operations/analytics','/operations/import/history','/operations/export/history'])await request(path,employeeToken,'GET',undefined,403);
 const report=await request('/operations/analytics?days=7',admin);assert.equal(report.daily.length,7);assert.ok(report.counts.all>=1);
 const readiness=await request('/admin/release-readiness',admin);assert.equal(readiness.technicalReady,false);assert.equal(readiness.releaseApproved,false);assert.ok(readiness.checks.some(c=>c.key==='administrator_mfa'&&c.status==='blocked'));
 await request('/operations/records/'+created.id,null,'GET',undefined,401);
 await request('/operations/records/999999999',admin,'GET',undefined,404);
 assert.deepEqual(errors,[]);
 console.log('PASS: real isolated API + Chromium, three role locales, five CSV samples, password gate, employee updates, manager-visible changes, session restore retry, scoped denial');
}finally{
 if(browser)await browser.close();
 for(const child of children.reverse())if(child.exitCode===null){child.kill();await once(child,'exit')}
 rmSync(dir,{recursive:true,force:true});
}
