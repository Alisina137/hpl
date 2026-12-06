import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {createMonitoring,createReadiness,safeErrorCode,isDatabaseUnavailable} from './monitoring.mjs';
test('health probe single-flight, cache and failure recovery',async()=>{
 let clock=10000,calls=0,fail=false;
 const ready=createReadiness(async()=>{calls++;if(fail)throw Error('private DB error')},{now:()=>clock,ttlMs:100,timeoutMs:100});
 const a=await Promise.all([ready(),ready(),ready()]);assert.ok(a.every(x=>x.ok));assert.equal(calls,1);
 await ready();assert.equal(calls,1);clock+=101;fail=true;assert.equal((await ready()).ok,false);assert.equal(calls,2);
 clock+=101;fail=false;assert.equal((await ready()).ok,true);
});
test('timed-out readiness does not fan out unfinished probes',async()=>{
 let clock=10000,calls=0,release;
 const ready=createReadiness(()=>{calls++;return new Promise(r=>release=r)},{now:()=>clock,ttlMs:5,timeoutMs:10});
 assert.equal((await ready()).ok,false);clock+=100;assert.equal((await ready()).ok,false);assert.equal(calls,1);release();await new Promise(r=>setImmediate(r));
});
test('request diagnostics never include raw paths, query or credentials',async()=>{
 let clock=10000,mono=0;const events=[],m=createMonitoring({now:()=>clock,monotonic:()=>mono,write:e=>events.push(e)});
 const app=express();app.use(m.request);app.get('/api/operations/records/:id/attachments/:file',(req,res)=>{mono+=2500;res.status(503).json({ok:false})});app.get('/api/health',(_req,res)=>res.json({ok:true}));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 try{const r=await fetch(base+'/api/operations/records/private-id/attachments/private-file?q=private-query',{headers:{Authorization:'Bearer private-token','X-Request-ID':'attacker-value'}});assert.equal(r.status,503);const id=r.headers.get('X-Request-ID');assert.match(id,/^[a-f0-9-]{36}$/);assert.notEqual(id,'attacker-value');await r.json();await (await fetch(base+'/api/health')).json();const d=m.snapshot();assert.equal(d.requests.total,2);assert.equal(d.requests.status.serverError,1);assert.equal(d.requests.groups.attachments.count,1);assert.equal(d.lastFailure.requestId,id);assert.equal(d.requests.active,0);assert.equal(d.requests.slow,1);const output=JSON.stringify({events,d});for(const secret of ['private-id','private-file','private-query','private-token','attacker-value'])assert.ok(!output.includes(secret));assert.equal(safeErrorCode({code:'secret email@example.test'}),'UNKNOWN');assert.ok(isDatabaseUnavailable({code:'ECONNRESET'}));assert.ok(!isDatabaseUnavailable({code:'23505'}));assert.ok(isDatabaseUnavailable({code:'57014'}));assert.ok(isDatabaseUnavailable({code:'55P03'}));m.setDraining();assert.equal(m.snapshot().draining,true)}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
});
