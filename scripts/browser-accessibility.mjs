import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {chromium} from 'playwright';
import {modules} from '../api/modules.mjs';
const origin='http://127.0.0.1:5173';
const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','--config','web/vite.config.js'],{env:{...process.env,FIELDOPS_API_PROXY:'http://127.0.0.1:9'},stdio:'ignore'});
let browser;
try{
 let ready=false;for(let i=0;i<100;i++){try{if((await fetch(origin)).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,150))}
 assert.ok(ready,'isolated web server did not start');
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'});
 await context.addInitScript(()=>sessionStorage.setItem('token','browser-test-only'));
 let locale='en';const keys=Object.keys(modules);
 const user=()=>({id:1,name:'UI Test Administrator',email:'ui-test@example.test',role:'admin',locale,active:true,must_change_password:false});
 const summary={total:0,assigned:0,unassigned:0,archived:0,byStatus:[]};
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.origin!==origin)return route.abort();
  if(!url.pathname.startsWith('/api/'))return route.continue();
  const path=url.pathname.slice(4);let payload;
  if(path==='/me')payload={user:user(),modules:keys};
  else if(path==='/me/locale'){locale=route.request().postDataJSON().locale;payload={user:user()}}
  else if(path==='/me/security')payload={otherSessions:0,sessionExpiresAt:'2026-12-06T10:00:00Z'};
  else if(path==='/overview')payload=Object.fromEntries(keys.map(k=>[k,summary]));
  else if(path==='/users')payload=[];
  else if(path==='/me/notifications')payload={items:[],unread:0};
  else if(path.endsWith('/analytics')){const days=Number(url.searchParams.get('days')||30);payload={module:'operations',day:'2026-12-06',from:'2026-12-01',previousFrom:'2026-11-01',previousTo:'2026-11-30',current:{total:2,assigned:1,finished:1,overdue:0},previous:{total:1,assigned:0,finished:0,overdue:1},counts:{all:2,assigned:1,finished:1,overdue:0},daily:Array.from({length:days},(_,i)=>({day:'fixture-'+i,count:i===0?2:0})),quality:{invalid:0,unassigned:1,missingDeadline:1},records:[],total:0};}
  else if(path.endsWith('/summary'))payload=summary;
  else if(path.endsWith('/records')||path.endsWith('/dashboard-records'))payload={records:[],total:0,page:1};
  else {return route.fulfill({status:404,json:{error:'Unmocked test route'}})}
  return route.fulfill({json:payload});
 });
 const page=await context.newPage(),errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(origin);
 await page.getByRole('heading',{name:'Organization overview',exact:true}).waitFor();
 const sidebar=page.locator('#workspace-navigation'),main=page.locator('#main-content');
 assert.ok(await sidebar.isVisible());
 await page.getByRole('button',{name:'Notifications',exact:true}).click();const notifications=page.getByRole('dialog',{name:'Notifications'});await notifications.waitFor();await notifications.getByText('No notifications match this filter.').waitFor();await page.keyboard.press('Escape');await notifications.waitFor({state:'hidden'});await page.waitForFunction(()=>document.activeElement?.classList.contains('notification-trigger'));
 await page.locator('.skip-main').focus();await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement.id),'main-content');
 const profile=page.locator('.profile-trigger');await profile.click();
 const dialog=page.getByRole('dialog',{name:'Account settings'});
 await dialog.waitFor();assert.equal(await main.evaluate(el=>el.inert),true);
 for(let j=0;j<14;j++){await page.keyboard.press(j%2?'Shift+Tab':'Tab');assert.ok(await dialog.evaluate(el=>el.contains(document.activeElement)),'focus escaped profile')}
 await page.keyboard.press('Escape');await dialog.waitFor({state:'hidden'});
 await page.waitForFunction(()=>document.activeElement?.classList.contains('profile-trigger'));
 assert.equal(await main.evaluate(el=>el.inert),false);
 await page.setViewportSize({width:390,height:844});
 const toggle=page.locator('.nav-toggle');await toggle.waitFor();assert.equal(await sidebar.isVisible(),false);
 await toggle.click();await sidebar.waitFor({state:'visible'});assert.equal(await main.evaluate(el=>el.inert),true);
 assert.ok((await sidebar.boundingBox()).x<2);
 await page.keyboard.press('Escape');await sidebar.waitFor({state:'hidden'});await page.waitForFunction(()=>document.activeElement?.classList.contains('nav-toggle'));
 await page.locator('.topright select').selectOption('fa');await page.waitForFunction(()=>document.querySelector('.shell')?.dir==='rtl');
 await toggle.click();await sidebar.waitFor({state:'visible'});
 const box=await sidebar.boundingBox();assert.ok(Math.abs(box.x+box.width-390)<3,'RTL drawer does not open at right edge');
 await sidebar.locator('nav button').nth(1).click();await sidebar.waitFor({state:'hidden'});
 await page.getByRole('heading',{name:'عملیات ساحوی',exact:true}).waitFor();
 await page.getByRole('button',{name:'تحلیل و کیفیت داده‌ها',exact:true}).click();const analytics=page.locator('.analytics-panel');await analytics.locator('table').waitFor();assert.equal(await analytics.locator('.analytics-chart>div').count(),30);await analytics.getByRole('button',{name:'۷ روز',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.analytics-chart>div').length===7);await page.locator('.tabs[aria-label]').first().getByRole('button').first().click();
 const queues=page.locator('.department-queues');await queues.getByRole('button').first().click();await queues.getByText('سابقه‌ای در این صف نیست.',{exact:true}).waitFor();
 await page.locator('.heading .primary').click();const form=page.getByRole('dialog');await form.waitFor();
 const date=form.locator('.local-date input');await date.fill('۱۴۰۵/۰۷/۳۱');assert.equal(await date.evaluate(el=>el.checkValidity()),false);
 await date.fill('۱۴۰۵/۰۹/۱۴');assert.equal(await date.evaluate(el=>el.checkValidity()),true);
 assert.ok((await form.locator('.date-reference').innerText()).includes('2026-12-05'));
 page.once('dialog',d=>d.accept());await page.keyboard.press('Escape');await form.waitFor({state:'hidden'});
 await page.setViewportSize({width:320,height:720});await page.waitForTimeout(150);
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'whole-page overflow at 320px');
 await page.locator('.heading .primary').click();const narrowForm=page.getByRole('dialog');await narrowForm.waitFor();
 const grid=narrowForm.locator('.formgrid');assert.equal(await grid.evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(' ').length),1,'narrow record form must use one column');
 assert.ok(await narrowForm.evaluate(el=>el.scrollWidth<=el.clientWidth+2),'narrow dialog overflow');
 page.once('dialog',d=>d.accept());await page.keyboard.press('Escape');await narrowForm.waitFor({state:'hidden'});
 await page.locator('.topright select').selectOption('ps');await page.waitForFunction(()=>document.querySelector('.shell')?.lang==='ps');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Pashto page overflow at 320px');
 assert.deepEqual(errors,[]);
 console.log('PASS: isolated Chromium desktop/mobile drawer, RTL, dialog focus, date validation, no page overflow');
}finally{
 if(browser)await browser.close();
 if(server.exitCode===null){server.kill();await once(server,'exit')}
}
