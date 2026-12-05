import test from 'node:test';
import assert from 'node:assert/strict';
import {recordLayouts,cardFields,assignmentChoices,effectiveAssignment,matchesRecord,recordMessages,recordText} from '../mobile/src/features/records/model.js';
import {mobileRecordQuery,filterMobileRows} from './mobile-records.mjs';
import {mobileRecordListPath} from '../mobile/src/services/api.js';
import {tr} from '../mobile/localization.js';
test('department card and search fields are explicit and cover all five modules',()=>{
 assert.equal(Object.keys(recordLayouts).length,5);
 assert.deepEqual(cardFields('logistics',{origin:'Kabul',destination:'Herat',contact:'hidden',driver:''}),[['origin','Kabul'],['destination','Herat']]);
 assert.equal(matchesRecord('operations',{name:'Site',external_key:'OP-1',payload:{location:'Kabul',priority:'High'}},'kabul','High'),true);
 assert.equal(matchesRecord('operations',{name:'Site',payload:{location:'Kabul',priority:'Normal'}},'kabul','High'),false);
 assert.equal(matchesRecord('inventory',{name:'Laptop',payload:{category:'Office Equipment'}},'','equipment'),true);
 assert.equal(matchesRecord('support',{name:'Case',payload:{channel:'Phone',field_note:'private note'}},'private',''),false);
 for(const k of Object.keys(recordMessages))for(const lang of ['fa','ps'])assert.notEqual(recordText(lang,k,tr),k);
});
test('mobile record query validates filters, uses fixed sort SQL and preserves role scope',()=>{
 const user={role:'employee',id:7,module:'operations'};
 const q=mobileRecordQuery('operations',{metric:'overdue',assignment:'all',sort:'name'},user);
 assert.equal(q.filters.assignment,'mine');assert.ok(q.where.includes('assigned_to=?'));assert.deepEqual(q.args,['operations',7]);assert.equal(q.order,'LOWER(name) ASC,id ASC');
 assert.equal(mobileRecordQuery('operations',{},user).scan,false);
 assert.equal(mobileRecordQuery('operations',{q:'Kabul'},user).scan,true);
 for(const input of [{sort:';DROP TABLE records'},{fieldValue:'unknown'},{metric:'invalid'},{q:['bad']}])assert.throws(()=>mobileRecordQuery('operations',input,user));
 assert.equal(effectiveAssignment('employee','mine','','all'),'mine');
 assert.deepEqual(assignmentChoices('employee','records','all'),[['mine','Assigned to you']]);
 assert.equal(filterMobileRows('operations',[{status:'Assigned',payload:{planned_date:'2026-12-01'}},{status:'Completed',payload:{planned_date:'2026-12-01'}}],q,'2026-12-06').length,1);
 assert.match(mobileRecordListPath('operations',{search:'A&B',fieldValue:'High',sort:'name'}),/q=A%26B/);
});
