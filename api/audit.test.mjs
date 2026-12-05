import test from 'node:test';
import assert from 'node:assert/strict';
import {recordChanges,auditView,auditDate,accountChanges} from './audit.mjs';
test('safe record changes omit private historical values',()=>{
 const changes=recordChanges('operations',{name:'Secret old',status:'Open',payload:'{"contact":"private@example.test","priority":"Normal","field_note":"old secret"}'},{name:'Secret new',status:'Assigned',payload:{contact:'new@example.test',priority:'High',field_note:'new secret'}});
 assert.deepEqual(changes.find(c=>c.field==='Priority'),{field:'Priority',before:'Normal',after:'High'});
 assert.deepEqual(changes.find(c=>c.field==='Status'),{field:'Status',before:'Open',after:'Assigned'});
 assert.ok(changes.find(c=>c.field==='Contact').private);assert.doesNotMatch(JSON.stringify(changes),/private@example|new secret|Secret new/);
});
test('employee history redacts other actor identity, reasons and metadata',()=>{
 const row={id:1,module:'operations',record_id:3,actor_id:2,actor:'Private Staff Name',action:'status: Open → Assigned — secret reason',kind:'status',change_details:JSON.stringify({changes:[{field:'Status',before:'Open',after:'Assigned'},{field:'Assignee ID',before:1,after:2}],accountId:'2'})};
 const result=auditView(row,{id:5,role:'employee'});assert.equal(result.actor,'Staff member');assert.equal(result.actor_id,null);assert.equal(result.changes.length,1);assert.deepEqual(result.meta,{});assert.doesNotMatch(JSON.stringify(result),/Private Staff Name|secret reason|Assignee ID|accountId/);assert.equal(auditView(row,{id:2,role:'employee'}).actor,'You');assert.equal(auditView({...row,change_details:null},{id:1,role:'admin'}).legacy,true);
});
test('Kabul day boundaries and account diff',()=>{
 assert.equal(auditDate('2026-12-05'),'2026-12-04T19:30:00.000Z');assert.equal(auditDate('2026-12-05',true),'2026-12-05T19:30:00.000Z');assert.throws(()=>auditDate('2026-02-30'));
 assert.deepEqual(accountChanges({before:{role:'employee',active:true,module:'operations'},after:{role:'manager',active:true,module:'logistics'}}).map(c=>c.field),['Role','Workspace']);
});
