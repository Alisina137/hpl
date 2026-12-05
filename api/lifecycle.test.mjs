import test from 'node:test';
import assert from 'node:assert/strict';
import {statusChoices,requiresReason,modules} from './modules.mjs';
test('phase 2 domain transitions and manager-only recovery',()=>{
 assert.deepEqual(statusChoices('operations','Open','employee'),['Assigned']);
 assert.deepEqual(statusChoices('logistics','Pending','employee'),['In transit','Exception']);
 assert.deepEqual(statusChoices('logistics','Exception','employee'),[]);
 assert.deepEqual(statusChoices('logistics','Exception','manager'),['In transit']);
 assert.equal(requiresReason('logistics','Exception','In transit'),true);
 assert.deepEqual(statusChoices('recruitment','Interview','employee'),[]);
 assert.deepEqual(statusChoices('recruitment','Interview','manager'),['Hired','Rejected','Screening']);
 assert.deepEqual(statusChoices('inventory','Maintenance','employee'),['Available']);
 assert.deepEqual(statusChoices('support','Resolved','employee'),[]);
 assert.deepEqual(statusChoices('support','Resolved','manager'),['Closed','Investigating']);
 assert.equal(requiresReason('inventory','Maintenance','Available'),false);
 for(const [module,spec] of Object.entries(modules))for(const state of spec.statuses)for(const role of ['employee','manager','admin'])assert.ok(statusChoices(module,state,role).every(next=>spec.statuses.includes(next)&&next!==state));
});
