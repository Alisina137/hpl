import test from 'node:test';
import assert from 'node:assert/strict';
import {configurationInput,feedbackInput,onboarding} from './organization.mjs';
test('organization and feedback inputs validate allowed departments, bounded text and stages',()=>{
 const body={name:' HPL Pilot ',departments:['support','operations'],stage:'planning',version:1};
 assert.deepEqual(configurationInput(body),{name:'HPL Pilot',departments:['operations','support'],stage:'planning',version:1});
 for(const bad of [{...body,departments:['unknown']},{...body,departments:['support','support']},{...body,stage:'pilot',departments:[]},{...body,version:0},{...body,name:'x\nx'},{...body,name:'x'.repeat(81)}])assert.throws(()=>configurationInput(bad));
 assert.throws(()=>feedbackInput({category:'bug',message:'short'}));assert.throws(()=>feedbackInput({category:'bad',message:'long enough feedback'}));assert.throws(()=>feedbackInput({category:'bug',message:'x'.repeat(1001)}));
 assert.equal(feedbackInput({category:'bug',message:' a reproducible issue '}).message,'a reproducible issue');assert.equal(new Set(onboarding.employee).size,5);
});
