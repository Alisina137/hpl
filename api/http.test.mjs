import test from 'node:test';
import assert from 'node:assert/strict';
import {http,isConnectionError} from '../mobile/http.js';
import {createServer} from 'node:http';
import {once} from 'node:events';
test('transport handles JSON, binary download, HTTP errors and timeout without retry',async()=>{
 let writes=0;
 const server=createServer((req,res)=>{
  if(req.url==='/slow'){writes++;setTimeout(()=>res.end('{}'),500);return}
  if(req.url==='/denied'){res.statusCode=401;res.end('{"error":"Session expired"}');return}
  if(req.url==='/csv'){res.setHeader('X-Export-Count','1');res.end('name\nsample');return}
  if(req.url==='/bad'){res.end('not json');return}
  res.end('{"ok":true}');
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');const base='http://127.0.0.1:'+server.address().port;
 try{
  assert.deepEqual((await http(base)).data,{ok:true});
  const csv=await http(base+'/csv',{},'blob');assert.equal(await csv.data.text(),'name\nsample');assert.equal(csv.headers.get('X-Export-Count'),'1');
  await assert.rejects(http(base+'/denied'),e=>e.status===401&&!isConnectionError(e));
  await assert.rejects(http(base+'/bad'),e=>e.code==='INVALID_RESPONSE');
  await assert.rejects(http(base+'/slow',{method:'POST'},'json',180),e=>e.code==='REQUEST_TIMEOUT'&&isConnectionError(e));assert.equal(writes,1);
  const controller=new AbortController();const pending=http(base+'/slow',{signal:controller.signal});controller.abort();await assert.rejects(pending,e=>e.code==='REQUEST_CANCELLED'&&!isConnectionError(e));
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve))}
});
