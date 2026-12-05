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

test('Solar Hijri input conversion round trips valid dates and rejects invalid dates',async()=>{
 const {toSolarHijri,fromSolarHijri,normalizeDigits,supportsSolarHijri}=await import('../mobile/localization.js');
 assert.ok(supportsSolarHijri());
 assert.equal(toSolarHijri('2026-12-05'),'1405/09/14');
 assert.equal(fromSolarHijri('۱۴۰۵/۰۹/۱۴'),'2026-12-05');
 assert.equal(fromSolarHijri('١٤٠٥/٠٩/١٤'),'2026-12-05');
 assert.equal(normalizeDigits('۱۴۰۵-٠٩-۱۴'),'1405-09-14');
 for(const day of ['2024-02-29','2024-03-20','2025-03-20','2025-03-21','2026-03-21','2000-01-01','2100-12-31'])assert.equal(fromSolarHijri(toSolarHijri(day)),day,day);
 for(const date of ['1405/07/31','1405/12/30','1405/13/01','1405/00/01','1405/01/00','junk','1405/1',''])assert.equal(fromSolarHijri(date),null,date);
 assert.equal(toSolarHijri('2026-02-30'),'');
});
test('localized dynamic validation preserves canonical columns, counts and unknown diagnostics',async()=>{
 const {localizedMessage}=await import('../mobile/localization.js');
 for(const lang of ['fa','ps']){
  assert.notEqual(localizedMessage(lang,'Expected 6 columns, got 4'),'Expected 6 columns, got 4');
  assert.notEqual(localizedMessage(lang,'Invalid status transition: Open → Completed'),'Invalid status transition: Open → Completed');
  assert.match(localizedMessage(lang,'Missing columns: external_key, name'),/external_key, name/);
  assert.notEqual(localizedMessage(lang,'Location is required'),'Location is required');
  assert.equal(localizedMessage(lang,'Unknown diagnostic 123'),'Unknown diagnostic 123');
 }
});
