import test from 'node:test';
import assert from 'node:assert/strict';
import {modules as backend,requiredFields as required,fieldOptions as options,nameLabels as names,dateFields as dates,multilineFields as multiline} from './modules.mjs';
import {modules,requiredFields,fieldOptions,nameLabels,dateFields,multilineFields} from '../mobile/src/domain/modules.js';
import {statusTone,statusColors,canUpdateRecord,isDirty,canSaveUpdate,fieldLabel} from '../mobile/src/domain/presentation.js';
import {colors,size,motion} from '../mobile/src/theme/tokens.js';
import {tr} from '../mobile/localization.js';
function luminance(hex){const rgb=hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
function contrast(a,b){const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (values[0]+.05)/(values[1]+.05)}
test('mobile metadata matches backend canonical module and form contracts',()=>{
 assert.deepEqual(modules,backend);assert.deepEqual(requiredFields,required);assert.deepEqual(fieldOptions,options);assert.deepEqual(nameLabels,names);assert.deepEqual(dateFields,dates);assert.deepEqual(multilineFields,multiline);
 for(const [module,config] of Object.entries(modules))for(const [key,label] of config.fields){assert.equal(fieldLabel(module,key),label);for(const lang of ['fa','ps'])assert.notEqual(tr(lang,label),label)}
});
test('status tones are meaningful and text contrast meets 4.5:1 for each status',()=>{
 for(const mod of Object.values(modules))for(const status of mod.statuses){const tone=statusColors(status);assert.ok(contrast(tone.foreground,tone.background)>=4.5,status)}
 assert.equal(statusTone('Exception'),'danger');assert.equal(statusTone('In progress'),'progress');assert.equal(statusTone('Completed'),'success');assert.equal(statusTone('Open',true),'archived');assert.equal(statusTone('__proto__'),'neutral');assert.ok(contrast(colors.text,colors.canvas)>=4.5);assert.ok(contrast(colors.onPrimary,colors.primary)>=4.5);assert.ok(size.touch>=44&&motion.reveal<=200);
});
test('record editing presentation honors scope, assignment, archive and allowed transitions',()=>{
 const record={module:'operations',assigned_to:7,status:'Assigned',payload:{field_note:'note'},allowed_statuses:['In progress','Open'],reason_statuses:['Open']};
 assert.equal(canUpdateRecord({id:7,role:'employee',module:'operations'},record),true);assert.equal(canUpdateRecord({id:8,role:'employee',module:'operations'},record),false);assert.equal(canUpdateRecord({id:7,role:'employee',module:'support'},record),false);assert.equal(canUpdateRecord({role:'manager',module:'support'},record),false);assert.equal(canUpdateRecord({role:'manager',module:'operations'},record),true);assert.equal(canUpdateRecord({role:'admin'},record),true);assert.equal(canUpdateRecord({role:'admin'},{...record,archived_at:'2026-01-01'}),false);
 assert.equal(isDirty(record,'Assigned','note',''),false);assert.equal(isDirty(record,'Assigned','new',''),true);assert.equal(canSaveUpdate(record,'Open','note','',false,false),false);assert.equal(canSaveUpdate(record,'Open','note','reason',false,false),true);assert.equal(canSaveUpdate(record,'Completed','note','',false,false),false);assert.equal(canSaveUpdate(record,'In progress','note','',false,true),false);assert.equal(canSaveUpdate(record,'Assigned','new','',false,false),true);
});

test('session and list API services keep existing local storage and canonical query contracts',async()=>{
 const {parseStoredSession,sessionKey}=await import('../mobile/src/services/session.js');
 const {recordListPath,apiUrl}=await import('../mobile/src/services/api.js');
 const token='a'.repeat(64),stored={server:'https://hpl-review.onrender.com',token};
 assert.equal(sessionKey,'fieldops-auth');assert.deepEqual(parseStoredSession(JSON.stringify(stored)),stored);
 for(const input of ['bad','null','{}',JSON.stringify({...stored,token:'invalid'}),JSON.stringify({...stored,server:'file:///tmp/x'})])assert.equal(parseStoredSession(input),null);
 const url=new URL(recordListPath('operations',{search:'Kabul & test',status:'In progress',tab:'mine',page:2}),'https://example.test');
 assert.equal(url.pathname,'/operations/records');assert.equal(url.searchParams.get('q'),'Kabul & test');assert.equal(url.searchParams.get('status'),'In progress');assert.equal(url.searchParams.get('assignment'),'mine');assert.equal(url.searchParams.get('page'),'2');assert.equal(apiUrl('https://example.test/','/me'),'https://example.test/api/me');
});
