import test from 'node:test';
import assert from 'node:assert/strict';
import {maintenanceStatus} from './maintenance.mjs';
test('maintenance reports aggregates only; no automatic deletion',()=>{
 const integrity={orphan_assignments:'0',orphan_attachments:'0',orphan_sessions:'0',private:'never expose'};
 const push={enabled:true,cycles:2,receiptFailures:1,invalidDevices:1,privateToken:'never expose'};
 const report=maintenanceStatus({health:{ok:true},integrity,expiredSessions:'3',obsoleteOnboarding:'4',unresolvedFeedback:'2',push});
 assert.equal(report.integrityOk,true);assert.equal(report.expiredSessions,3);assert.equal(report.obsoleteOnboarding,4);assert.equal(report.push.receiptFailures,1);assert.equal(report.automaticCleanup,false);assert.ok(!JSON.stringify(report).includes('never expose'));
 assert.equal(maintenanceStatus({health:{ok:false},integrity:{...integrity,orphan_sessions:'1'},expiredSessions:0,obsoleteOnboarding:0,unresolvedFeedback:0,push}).integrityOk,false);
});
