import test from 'node:test';
import assert from 'node:assert/strict';
import {createLimiter,originAllowlist,apiSecurity,authLimiters} from './security.mjs';
import express from 'express';
import {once} from 'node:events';
test('bounded limiter expires, rejects excess and clears successful credential bucket',()=>{
 let now=0;const limiter=createLimiter({limit:2,windowMs:1000,maxKeys:2,clock:()=>now});
 assert.ok(limiter.take('a').ok);assert.ok(limiter.take('a').ok);assert.equal(limiter.take('a').retryAfter,1);assert.ok(limiter.take('b').ok);assert.equal(limiter.take('c').ok,false);
 limiter.clear('a');assert.ok(limiter.take('c').ok);now=1001;assert.ok(limiter.take('d').ok);
});
test('CORS exact allowlist, no-store, OPTIONS, rate limit and spoofed proxy headers',async()=>{
 const app=express();app.set('trust proxy',false);app.use('/api',apiSecurity(originAllowlist({FIELDOPS_ALLOWED_ORIGINS:'https://example.test'})));app.use(express.json());
 const limits=authLimiters();app.post('/api/login',limits.login,(_req,res)=>res.status(401).json({error:'Invalid credentials'}));
 app.get('/api/health',(_req,res)=>res.json({ok:true}));
 const server=app.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 try{
  let r=await fetch(base+'/api/health',{headers:{Origin:'https://example.test'}});assert.equal(r.status,200);assert.equal(r.headers.get('access-control-allow-origin'),'https://example.test');assert.equal(r.headers.get('cache-control'),'no-store');
  r=await fetch(base+'/api/health',{headers:{Origin:'https://example.test.evil.test'}});assert.equal(r.status,403);assert.equal(r.headers.get('access-control-allow-origin'),null);
  r=await fetch(base+'/api/login',{method:'OPTIONS',headers:{Origin:'https://example.test'}});assert.equal(r.status,204);
  for(let i=0;i<9;i++){r=await fetch(base+'/api/login',{method:'POST',headers:{'Content-Type':'application/json','X-Forwarded-For':'192.0.2.'+i},body:JSON.stringify({email:i%2?'Example@TEST.test':' example@test.test '})});assert.equal(r.status,i<8?401:429)}
  assert.ok(Number(r.headers.get('retry-after'))>0);
 }finally{await new Promise(resolve=>server.close(resolve))}
 assert.throws(()=>originAllowlist({FIELDOPS_ALLOWED_ORIGINS:'*'}));
});
