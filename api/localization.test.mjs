import test from 'node:test';
import assert from 'node:assert/strict';
import {modules,fieldOptions,nameLabels} from './modules.mjs';
import {tr,language,isRTL,formatKabul,localizedFieldValue,messages} from '../mobile/localization.js';
test('all five domains have Dari and Pashto display labels with stable canonical data',()=>{
 for(const lang of ['fa','ps']){
  for(const mod of Object.values(modules)){for(const key of [mod.label,...mod.statuses,...mod.fields.map(([,label])=>label)]){assert.ok(messages[key]?.[lang==='fa'?0:1],key);assert.equal(tr('en',key),key)}}
  for(const key of [...Object.values(fieldOptions).flat(),...Object.values(nameLabels)])assert.ok(messages[key],key);
 }
 assert.equal(isRTL('en'),false);assert.equal(isRTL('fa'),true);assert.equal(isRTL('ps'),true);assert.equal(language('invalid'),'en');
 assert.equal(localizedFieldValue('fa','contact','test@example.test'),'test@example.test');
 assert.equal(localizedFieldValue('ps','serial','AST-101'),'AST-101');
});
test('Kabul dates use Afghan Solar Hijri names, English Gregorian, and preserve midnight boundary',()=>{
 const date='2026-12-05T10:00:00Z';assert.match(formatKabul('en',date),/5 Dec 2026.*14:30/);assert.match(formatKabul('fa',date),/قوس.*14:30/);assert.match(formatKabul('ps',date),/لیندۍ.*14:30/);
 assert.match(formatKabul('en','2026-12-04T20:00:00Z'),/5 Dec 2026.*00:30/);
 assert.equal(formatKabul('en',null),'Not recorded');assert.match(formatKabul('fa','2026-12-05',false),/قوس/);
});

test('administrative localization covers audit status, privacy messages and credential labels',async()=>{
 const {auditAction,auditValue}=await import('../mobile/localization.js');
 for(const lang of ['fa','ps']){
  for(const key of ['TEAM MANAGEMENT','Account ID','Full name','Email / login','Temporary password','Sign-in field','ACTIVITY & AUDIT','Account changes','Import & export','CSV column requirements','Workspace access denied','Email already exists'])assert.notEqual(tr(lang,key),key,key);
  assert.equal(auditAction(lang,'status: Open → Assigned'),tr(lang,'Status')+': '+tr(lang,'Open')+' → '+tr(lang,'Assigned'));
  assert.equal(auditValue(lang,true),tr(lang,'Yes'));
  assert.equal(tr(lang,'OPS-101'),'OPS-101');
 }
});
