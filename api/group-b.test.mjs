import test from 'node:test';
import assert from 'node:assert/strict';
import {apiErrorHandler} from './api-errors.mjs';
import {isAccessFailure,isCurrentResponse,isUncertainWrite} from '../mobile/src/services/request-state.js';
test('request sequence rejects older connection results and access failures clear stale data',()=>{
 assert.equal(isCurrentResponse(2,3),false);assert.equal(isCurrentResponse(3,3),true);assert.equal(isCurrentResponse(4,3),true);
 for(const status of [401,403,404])assert.equal(isAccessFailure(status),true);
 for(const status of [400,409,429,503])assert.equal(isAccessFailure(status),false);
 assert.equal(isUncertainWrite({status:409}),false);assert.equal(isUncertainWrite({status:503}),true);assert.equal(isUncertainWrite({code:'REQUEST_TIMEOUT'}),true);
});
test('API errors preserve status, correlation and privacy',()=>{
 const events=[];const handler=apiErrorHandler({event:(...args)=>events.push(args)});
 function run(error,headersSent=false){const result={};const res={headersSent,status(n){result.status=n;return this},json(data){result.data=data;return this},destroy(){result.destroyed=true}};handler(error,{requestId:'test-id'},res,()=>{});return result}
 assert.deepEqual(run({type:'entity.parse.failed'}),{status:400,data:{error:'Invalid JSON request'}});
 assert.deepEqual(run({type:'entity.too.large'}),{status:413,data:{error:'Request is too large'}});
 assert.deepEqual(run({code:'ECONNRESET',message:'private'}),{status:503,data:{error:'Service temporarily unavailable',requestId:'test-id'}});
 assert.deepEqual(run({message:'secret SQL'}),{status:500,data:{error:'Unexpected server error',requestId:'test-id'}});
 assert.deepEqual(run({type:'entity.parse.failed'},true),{destroyed:true});
 assert.equal(events.length,2);assert.ok(!JSON.stringify(events).includes('secret SQL'));
});
