import test from 'node:test';
import assert from 'node:assert/strict';
import {organizationDirty,refreshDraft} from '../mobile/src/features/profile/pilot-draft.js';
test('pilot draft survives unrelated refreshes and blocks stale configuration writes',()=>{
 const previous={name:'HPL',departments:['operations','support'],stage:'planning',version:1},draft={name:'Edited HPL',departments:['support','operations'],stage:'planning'};
 assert.equal(organizationDirty({...draft,name:'HPL'},previous),false);
 assert.equal(organizationDirty(draft,previous),true);
 assert.deepEqual(refreshDraft(draft,previous,previous),{draft,conflict:false});
 assert.deepEqual(refreshDraft(draft,previous,{...previous,version:2}),{draft,conflict:true});
 assert.deepEqual(refreshDraft(previous,previous,{...previous,name:'Server',version:2}),{draft:{name:'Server',departments:previous.departments,stage:'planning'},conflict:false});
});
