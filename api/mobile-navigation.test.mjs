import test from 'node:test';
import assert from 'node:assert/strict';
import {tabsFor,startTab,canNavigate,isRecordRoute,backDestination} from '../mobile/src/navigation/routes.js';
import {normalizeEndpoint,defaultServer,REVIEW_API} from '../mobile/src/features/auth/connection.js';
import {tr} from '../mobile/localization.js';
import {bottomNavLayout,responsiveBottomNav} from '../mobile/src/navigation/layout.js';
import {ANDROID_NAV_CLEARANCE} from '../mobile/src/theme/system-bars.js';
import {execFileSync} from 'node:child_process';
import {recordLayouts} from '../mobile/src/features/records/model.js';
import {inflateSync} from 'node:zlib';
import {navIconAssets} from '../mobile/src/navigation/nav-icon-assets.js';
test('role tab destinations and back behavior are explicit',()=>{
 assert.deepEqual(tabsFor('employee').map(t=>t.key),['home','mine','records','profile']);
 assert.deepEqual(tabsFor('manager').map(t=>t.key),['home','records','team','activity','profile']);
 assert.deepEqual(tabsFor('admin').map(t=>t.key),['overview','workspaces','team','activity','profile']);
 assert.equal(startTab('admin'),'overview');assert.equal(startTab('employee'),'home');assert.equal(startTab('unknown'),null);
 assert.equal(canNavigate('employee','team'),false);assert.equal(canNavigate('manager','workspaces'),false);assert.equal(canNavigate('admin','mine'),false);
 assert.equal(isRecordRoute('workspaces',false),false);assert.equal(isRecordRoute('workspaces',true),true);assert.equal(isRecordRoute('home',false),false);
 assert.deepEqual(backDestination('admin','workspaces',true),{tab:'workspaces',workspaceOpen:false});assert.deepEqual(backDestination('manager','team',false),{tab:'home',workspaceOpen:false});assert.equal(backDestination('employee','home',false),null);
 for(const role of ['employee','manager','admin'])for(const t of tabsFor(role))for(const lang of ['fa','ps'])assert.notEqual(tr(lang,t.label),t.label,t.label);
});
test('production API endpoints require HTTPS; development supports explicit local origin',()=>{
 assert.equal(defaultServer('',false),REVIEW_API);assert.equal(defaultServer('',true),'http://10.0.2.2:4000');
 assert.equal(normalizeEndpoint('https://example.test/',false),'https://example.test');
 assert.equal(normalizeEndpoint('http://127.0.0.1:4000',true),'http://127.0.0.1:4000');
 for(const input of ['http://127.0.0.1:4000','https://user:secret@example.test','https://example.test/path','https://example.test/?q=1','file:///a','bad'])assert.equal(normalizeEndpoint(input,false),null);
});

test('all role navigation icons are unique valid bundled 3x transparent PNG masks',()=>{
 const keys=new Set([...['employee','manager','admin'].flatMap(role=>tabsFor(role).map(t=>t.icon)),'back-left','back-right']);
 assert.equal(keys.size,10);for(const layout of Object.values(recordLayouts))keys.add(layout.icon);for(const key of ['bell','search','filter','calendar','scan','truck','package','headset','plus','edit','check','check-all','alert','clock','refresh','close','attach','camera','upload','download','share','trash','save','transfer','history','eye','shield','globe','logout'])keys.add(key);assert.equal(Object.keys(navIconAssets).length,keys.size);assert.equal(new Set(Object.values(navIconAssets)).size,keys.size);
 for(const key of keys){
  const uri=navIconAssets[key];assert.ok(uri?.startsWith('data:image/png;base64,'),key);
  const bytes=Buffer.from(uri.split(',')[1],'base64');assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(bytes.readUInt32BE(16),72);assert.equal(bytes.readUInt32BE(20),72);assert.equal(bytes[24],4);assert.equal(bytes[25],3);
  let offset=8;const data=[];let alpha;while(offset+12<=bytes.length){const size=bytes.readUInt32BE(offset),tag=bytes.toString('ascii',offset+4,offset+8),body=bytes.subarray(offset+8,offset+8+size);if(tag==='IDAT')data.push(body);if(tag==='tRNS')alpha=body;offset+=12+size;}
  assert.equal(alpha[0],0);assert.equal(alpha[15],255);const pixels=inflateSync(Buffer.concat(data));assert.equal(pixels.length,72*37);assert.ok(pixels.some(v=>v!==0));
 }
 assert.equal(tabsFor('admin')[0].icon,'overview');
});

test('compact navigation retains accessible touch height and system bar protection',()=>{
 const n=bottomNavLayout;
 assert.ok(n.itemMinHeight>=48);
 assert.ok(n.indicatorHeight+n.itemGap+n.labelLineHeight<=n.itemMinHeight);
 assert.ok(n.iconSize<=n.indicatorHeight&&n.labelSize>=11);
 assert.equal(n.itemMinHeight+2*n.verticalPadding,56);
 assert.equal(ANDROID_NAV_CLEARANCE,56);
});

test('responsive navigation retains default height and grows for large OS text',()=>{assert.equal(responsiveBottomNav(360,5,1).itemMinHeight,48);assert.ok(responsiveBottomNav(240,5,1).indicatorWidth<=40);assert.ok(responsiveBottomNav(320,5,2).itemMinHeight>=90);assert.equal(responsiveBottomNav(768,4,1).indicatorWidth,40);assert.ok(responsiveBottomNav(NaN,0,NaN).itemMinHeight>=48)});

test('icon generator and committed assets are reproducible',()=>{assert.match(execFileSync(process.execPath,['scripts/generate-nav-icons.mjs','--check'],{encoding:'utf8'}),/Verified 39 bundled icons/)});
