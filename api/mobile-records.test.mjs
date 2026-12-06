import test from 'node:test';
import assert from 'node:assert/strict';
import {recordLayouts,cardFields,assignmentChoices,effectiveAssignment,matchesRecord,recordMessages,recordText} from '../mobile/src/features/records/model.js';
import {mobileRecordQuery,filterMobileRows} from './mobile-records.mjs';
import {mobileRecordListPath} from '../mobile/src/services/api.js';
import {tr} from '../mobile/localization.js';
import {myWorkDefaultMetric,myWorkTabs,myWorkExtraQueues,myWorkSelection,myWorkFilterCount,compactWorkFields,myWorkMessages,myWorkText,recordBrowseTabs,recordBrowseSelection,recordBrowseFilterCount} from '../mobile/src/features/records/my-work-model.js';
import {defaultRecordOptions} from '../mobile/src/features/records/model.js';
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

test('employee work queues and compact cards preserve assigned scope and all modules',()=>{const user={role:'employee',id:7,module:'operations'};assert.equal(myWorkDefaultMetric,'outstanding');for(const [key] of myWorkTabs){const q=mobileRecordQuery('operations',{metric:key,assignment:'mine'},user);assert.equal(q.filters.assignment,'mine')}assert.equal(myWorkSelection('outstanding','',defaultRecordOptions),'outstanding');assert.equal(myWorkSelection('all','', {...defaultRecordOptions,date:'2026-12-06'}),'schedule');assert.equal(myWorkSelection('dueToday','',defaultRecordOptions),'custom');assert.equal(myWorkSelection('all','Assigned',defaultRecordOptions),'custom');assert.equal(myWorkFilterCount('outstanding','',defaultRecordOptions),0);assert.ok(myWorkFilterCount('all','Assigned',defaultRecordOptions)>0);assert.equal(myWorkExtraQueues('inventory').some(([k])=>k==='dueToday'),false);assert.deepEqual(compactWorkFields('operations',{location:'Kabul',planned_date:'2026-12-06',priority:'High'}),[['planned_date','2026-12-06'],['location','Kabul']]);assert.equal(compactWorkFields('logistics',{origin:'A',destination:'B',expected_date:'2026-12-06'}).length,2);for(const k of Object.keys(myWorkMessages))for(const lang of ['fa','ps'])assert.notEqual(myWorkText(lang,k,tr),k)});

test('manager workload filters use a validated exact assignee and cannot be used by employees',()=>{const manager={role:'manager',module:'operations',id:2};const q=mobileRecordQuery('operations',{assigneeId:'7',metric:'outstanding',assignment:'assigned'},manager);assert.match(q.where,/assigned_to=\?/);assert.deepEqual(q.args,['operations',7]);for(const id of ['0','-1','1 OR 1=1','1.2','9999999999999999', ['7']])assert.throws(()=>mobileRecordQuery('operations',{assigneeId:id},manager));assert.throws(()=>mobileRecordQuery('operations',{assigneeId:'7'},{role:'employee',module:'operations',id:7}),e=>e.httpStatus===403);assert.throws(()=>mobileRecordQuery('support',{assigneeId:'7'},manager),e=>e.httpStatus===403);assert.match(mobileRecordListPath('operations',{assigneeId:'7'}),/assigneeId=7/);assert.ok(!mobileRecordListPath('operations').includes('assigneeId='))});

test('shared Records layout preserves department browsing, assignment and archive selection',()=>{const u={role:'employee',id:7,module:'operations'},manager={role:'manager',id:2,module:'operations'};for(const [metric] of recordBrowseTabs){const q=mobileRecordQuery('operations',{view:'records',metric,assignment:'all'},u);assert.equal(q.filters.assignment,'all');assert.deepEqual(q.args,['operations']);assert.equal(mobileRecordQuery('operations',{metric,assignment:'all'},u).filters.assignment,'mine');assert.equal(mobileRecordQuery('operations',{view:'records',metric,assignment:'mine'},u).filters.assignment,'mine')}assert.equal(mobileRecordQuery('operations',{view:'records',date:'2026-12-06',assignment:'all'},u).filters.assignment,'mine');assert.throws(()=>mobileRecordQuery('operations',{view:'records',archive:'archived'},u),e=>e.httpStatus===403);assert.match(mobileRecordQuery('operations',{view:'records',archive:'archived'},manager).where,/archived_at IS NOT NULL/);assert.throws(()=>mobileRecordQuery('operations',{view:'invalid'},u));assert.equal(recordBrowseSelection('','',defaultRecordOptions),'all');assert.equal(recordBrowseSelection('','',{...defaultRecordOptions,archive:'archived'}),'archive');assert.ok(recordBrowseFilterCount('','',{...defaultRecordOptions,assigneeId:'7'})>0);assert.match(mobileRecordListPath('operations',{browse:true}),/view=records/);assert.ok(!mobileRecordListPath('operations').includes('view='))});
