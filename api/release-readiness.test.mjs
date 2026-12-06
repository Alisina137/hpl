import test from 'node:test';
import assert from 'node:assert/strict';
import {readinessReport,manualGates,technicalGates} from './release-readiness.mjs';
import {evaluateEvidence} from '../scripts/release-evidence.mjs';
test('technical checks never grant production approval',()=>{
 const base={revision:'a'.repeat(40),environment:'production',stage:'closed'};
 const checks=technicalGates.map(key=>({key,status:'pass'}));const ok=readinessReport({...base,checks});
 assert.equal(ok.technicalReady,true);assert.equal(ok.releaseApproved,false);
 assert.equal(readinessReport({...base,checks:[]}).technicalReady,false);assert.equal(readinessReport({...base,checks:checks.slice(1)}).technicalReady,false);assert.equal(readinessReport({...base,checks:[...checks.slice(1),checks[1]]}).technicalReady,false);assert.equal(readinessReport({...base,checks,environment:'review'}).technicalReady,false);assert.equal(readinessReport({...base,checks,stage:'planning'}).technicalReady,false);
 for(const status of ['blocked','unknown'])assert.equal(readinessReport({...base,checks:[{key:'schema_current',status}]}).technicalReady,false);
 assert.ok(manualGates.includes('restore_drill'));
});
test('release evidence is revision scoped, explicit, complete and time bounded',()=>{
 const now=Date.parse('2026-12-06T12:00:00Z'),revision='a'.repeat(40);
 const evidence={revision,runtime:'1.4.1',environment:'production',approver:'Release owner',checks:Object.fromEntries(manualGates.map(k=>[k,{status:'pass',at:'2026-12-06T11:00:00Z',reference:'Internal acceptance record'}]))};
 assert.equal(evaluateEvidence(evidence,{revision,runtime:'1.4.1',now}).length,0);
 assert.ok(evaluateEvidence({...evidence,revision:'b'.repeat(40)},{revision,runtime:'1.4.1',now}).length);
 assert.ok(evaluateEvidence({...evidence,checks:{}},{revision,runtime:'1.4.1',now}).length>=manualGates.length);
 assert.ok(evaluateEvidence(evidence,{revision,runtime:'1.4.1',now:now+31*86400000}).length);
 assert.ok(evaluateEvidence({...evidence,environment:'preview'},{revision,runtime:'1.4.1',now}).length);
});
