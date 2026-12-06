import test from 'node:test';import assert from 'node:assert/strict';import {buildNotices,noticeScope,validNoticeKey,pushPayload,validPushToken,unseenKeys,isNoticeRead,noticeKeys} from './mobile-notifications.mjs';import {sendPush,pushCycle} from './mobile-push.mjs';import {badgeLabel,visibleNotices,notificationMessages,notificationText} from '../mobile/src/features/notifications/model.js';import {tr} from '../mobile/localization.js';
test('notifications respect current assignment and contain only permitted activity and dates',()=>{const user={id:7,role:'employee',module:'operations'},row={id:1,module:'operations',external_key:'X',name:'Test',status:'Assigned',assigned_to:7,payload:{planned_date:'2026-12-06'}},events=[{id:2,record_id:1,actor_id:8,event_kind:'assignment',change_details:JSON.stringify({changes:[{field:'Assignee ID',after:'7'}]})},{id:3,record_id:1,actor_id:8,event_kind:'assignment',change_details:JSON.stringify({changes:[{field:'Assignee ID',after:'9'}]})},{id:4,record_id:1,actor_id:7,event_kind:'status'}];const items=buildNotices(user,[row,{...row,id:2,assigned_to:9},{...row,id:3,archived_at:'x'},{...row,id:4,status:'Completed'}],events,'2026-12-06');assert.deepEqual(items.map(n=>n.key),['d:1:2026-12-06:dueToday','a:2']);assert.ok(items.every(n=>validNoticeKey(n.key)));assert.deepEqual(noticeScope(user).args,['operations',7]);assert.equal(buildNotices(user,[{...row,assigned_to:8}],events,'2026-12-06').length,0);assert.deepEqual(unseenKeys(items,['a:2']),['d:1:2026-12-06:dueToday']);assert.equal(visibleNotices(items,'reminders').length,1);assert.equal(badgeLabel(100),'99+');for(const k of Object.keys(notificationMessages))for(const lang of ['fa','ps'])assert.notEqual(notificationText(lang,k,tr),k)});
test('push only sends generic localized content and valid token syntax',async()=>{const token='ExpoPushToken[abcdefghijklmno]';assert.ok(validPushToken(token));assert.ok(!validPushToken('https://evil.example'));const payload=pushPayload(token,'fa');assert.deepEqual(payload.data,{screen:'notifications'});assert.equal(payload.channelId,'fieldops-activity');const ticket=await sendPush(token,'en',async(url,opts)=>{assert.equal(url,'https://exp.host/--/api/v2/push/send');assert.deepEqual(JSON.parse(opts.body)[0],pushPayload(token,'en'));return {ok:true,json:async()=>({data:[{status:'ok',id:'fixture-ticket'}]})}});assert.equal(ticket.id,'fixture-ticket')});

test('one notification per operation, legacy pair, old read/seen keys and separate operations',()=>{
 const user={id:7,role:'employee',module:'operations'},row={id:1,module:'operations',external_key:'X',name:'Test',status:'Assigned',assigned_to:7,payload:{}};
 const timestamp='2026-12-06T09:28:20.287Z',op='12345678-1234-4234-8234-123456789abc',op2='22345678-1234-4234-8234-123456789abc';
 const event=(id,action,event_kind,operation,actor=8,record_id=1)=>({id,action,event_kind,record_id,actor_id:actor,created_at:timestamp,change_details:JSON.stringify({...(operation?{notificationOperationId:operation}:{}),changes:event_kind==='assignment'?[{field:'Assignee ID',after:'7'}]:[]})});
 const pair=[event(12,'assigned','assignment',op),event(11,'created','record',op)];
 const get=(events,u=user,rows=[row])=>buildNotices(u,rows,events,'2026-12-06');
 const [combined]=get(pair);assert.equal(get(pair).length,1);assert.equal(combined.kind,'assignment');assert.equal(combined.title_key,'New assignment');assert.deepEqual(noticeKeys(combined),['a:12','a:11']);assert.equal(isNoticeRead(combined,new Set(['a:11'])),true);assert.equal(isNoticeRead(combined,new Set()),false);assert.deepEqual(unseenKeys([combined],['a:11']),[]);assert.deepEqual(unseenKeys([combined],[]),['a:12']);
 assert.equal(get(pair,{...user,role:'manager'})[0].title_key,'Record created and assigned');
 assert.equal(get([event(12,'assigned','assignment'),event(11,'created','record')]).length,1);
 assert.equal(get([event(12,'assigned','assignment'),event(10,'created','record')]).length,2);
 assert.equal(get([event(12,'assigned','assignment',op),event(11,'created','record',op2)]).length,2);
 assert.equal(get([event(12,'assigned','assignment'),event(11,'updated','record',null,9)]).length,2);
 assert.equal(get([event(12,'assigned','assignment'),event(11,'attachment added','record')]).length,2);
 assert.equal(get([event(12,'updated','record'),event(11,'updated','record')]).length,2);
 const edit=get([event(15,'field note updated','record',op),event(14,'status: Open → Assigned','status',op)])[0];assert.equal(edit.kind,'status');assert.equal(edit.related_keys.length,2);
 assert.equal(get(pair,user,[{...row,assigned_to:9}]).length,0);
 const old=get([event(12,'assigned','assignment'),event(11,'created','record')])[0];assert.equal(old.title_key,'New assignment');
 for(const key of [combined.title_key,combined.message_key,edit.title_key,edit.message_key])for(const lang of ['fa','ps'])assert.notEqual(notificationText(lang,key,tr),key);
});

test('push receipt failures rotate the failed device without changing seen keys or resending',async()=>{
 const prev={HPL_PUSH_ENABLED:process.env.HPL_PUSH_ENABLED,HPL_EXPO_ACCESS_TOKEN:process.env.HPL_EXPO_ACCESS_TOKEN};
 process.env.HPL_PUSH_ENABLED='true';process.env.HPL_EXPO_ACCESS_TOKEN='fixture-secret';
 const now=Date.now(),device={push_token:'fixture-token',session_hash:'fixture-session',ticket_id:'fixture-ticket',ticket_at:now-3600000,checked_at:0};
 const writes=[],calls=[],db={prepare(sql){return {all:async()=>[device],get:async()=>null,run:async(...args)=>{writes.push({sql,args});return {changes:1}}}},transaction:async work=>work()};
 try{
  const failed=await pushCycle(db,{now,fetcher:async url=>{calls.push(url);throw Error('fixture network failure')}});
  assert.equal(failed.failures,1);assert.equal(failed.accepted,0);assert.equal(writes.length,1);assert.match(writes[0].sql,/SET checked_at=/);assert.ok(!writes[0].sql.includes('seen_keys'));assert.equal(calls.length,1);assert.ok(calls[0].endsWith('/getReceipts'));
  writes.length=0;calls.length=0;
  const receipt=await pushCycle(db,{now,fetcher:async url=>{calls.push(url);return {ok:true,json:async()=>({data:{'fixture-ticket':{status:'error',details:{error:'MessageTooBig'}}}})}}});
  assert.equal(receipt.receiptFailures,1);assert.equal(receipt.accepted,0);assert.equal(calls.length,1);assert.match(writes[0].sql,/SET ticket_id=NULL/);
 }finally{for(const [k,v] of Object.entries(prev)){if(v===undefined)delete process.env[k];else process.env[k]=v}}
});
