import {classify,kabulDay} from './mobile-dashboard.mjs';
import {modules} from './modules.mjs';
const recentDays=14,limit=100;
const cutoff=now=>new Date(now-recentDays*86400000).toISOString();
const str=v=>String(v??'');
export const validNoticeKey=k=>typeof k==='string'&&(/^(a:[1-9][0-9]{0,15}|d:[1-9][0-9]{0,15}:\d{4}-\d{2}-\d{2}:(dueToday|overdue|upcoming))$/).test(k);
export function noticeScope(user){if(user.role==='admin')return {where:'',args:[]};if(!Object.hasOwn(modules,user.module))throw Error('Invalid notification scope');return {where:' AND r.module=?'+(user.role==='employee'?' AND r.assigned_to=?':''),args:[user.module,...(user.role==='employee'?[user.id]:[])]}}
const detailsOf=e=>{try{const d=typeof e.change_details==='string'?JSON.parse(e.change_details):e.change_details;return d&&typeof d==='object'?d:{}}catch{return {}}};
const eventKind=e=>e.event_kind==='assignment'?'assignment':e.event_kind==='status'?'status':e.event_kind==='record'||e.event_kind==='import'?'record':null;
const operationId=e=>{const id=detailsOf(e).notificationOperationId;return typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id)?id:null};
const scopeKey=e=>JSON.stringify([str(e.record_id),str(e.actor_id)]);
const sameTimestamp=(a,b)=>a.created_at!=null&&b.created_at!=null&&String(a.created_at)===String(b.created_at);
function consecutive(a,b){try{return BigInt(a.id)===BigInt(b.id)+1n}catch{return false}}
// Older audits lack an operation ID. Only join adjacent, same-actor/record/time
// events matching the create/edit emission order, never two primary actions.
function legacyCompanion(group,e){
 const last=group.events.at(-1);
 if(group.operation||operationId(e)||scopeKey(last)!==scopeKey(e)||!sameTimestamp(last,e)||!consecutive(last,e))return false;
 const primary=e.action==='created'||e.action==='updated'||e.event_kind==='status';
 const first=group.events[0],assignment=first.action==='assigned'||first.action==='unassigned',note=first.action==='field note updated';
 if(group.events.length===1)return (assignment&&(primary||e.action==='field note updated'))||(note&&(e.action==='updated'||e.event_kind==='status'));
 return group.events.length===2&&assignment&&last.action==='field note updated'&&(e.action==='updated'||e.event_kind==='status');
}
const priority={assignment:3,status:2,record:1};
export const noticeKeys=n=>Array.isArray(n.related_keys)&&n.related_keys.length?n.related_keys:[n.key];
export const isNoticeRead=(n,read)=>noticeKeys(n).some(k=>read.has(k));
function describeGroup(user,events,kind){
 const created=events.some(e=>e.action==='created'||String(e.action||'').startsWith('import created')),assignment=events.find(e=>eventKind(e)==='assignment'),note=events.some(e=>e.action==='field note updated');
 if(kind==='assignment'){
  if(created)return user.role==='employee'?['New assignment','A new record was assigned to you.']:['Record created and assigned','A new record was created and assigned.'];
  if(user.role==='employee')return ['Assignment changed',events.length>1?'Your assignment and record information changed.':'A record was assigned to you.'];
  return ['Assignment changed',assignment?.action?.startsWith('unassigned')?'The record assignment was removed.':events.length>1?'The assignment and record information changed.':'The record assignment changed.'];
 }
 if(kind==='status')return ['Status changed',events.length>1?'The record status and other information changed.':'The record status changed.'];
 if(created)return ['Record created','A new record was created.'];
 if(note)return ['Record updated','A field note was updated.'];
 if(events[0].action==='review requested')return ['Review requested','A record is ready for review.'];
 if(events[0].action==='review approved')return ['Review approved','A record review was approved.'];
 if(events[0].action==='review changes requested')return ['Review changes requested','A reviewer requested changes.'];
 if(events[0].action==='workflow comment')return ['Workflow comment','A record comment was added.'];
 if(events[0].action==='attachment added')return ['Record updated','An attachment was added.'];
 if(events[0].action==='attachment removed')return ['Record updated','An attachment was removed.'];
 return ['Record updated','Record information changed.'];
}
export function buildNotices(user,rows,events,day){
 const notices=[],current=new Map(rows.filter(r=>!r.archived_at&&(user.role==='admin'||r.module===user.module)&&(user.role!=='employee'||str(r.assigned_to)===str(user.id))).map(r=>[str(r.id),r]));
 const groups=[],operations=new Map();
 for(const e of events){
  const row=current.get(str(e.record_id)),kind=eventKind(e);if(!row||str(e.actor_id)===str(user.id)||!kind)continue;
  if(user.role==='employee'&&['workflow comment','review requested','review approved','review changes requested'].includes(e.action)&&str(detailsOf(e).workflowAssignee)!==str(user.id))continue;
  if(kind==='assignment'&&user.role==='employee'){const changes=detailsOf(e).changes;if(!Array.isArray(changes)||!changes.some(c=>c.field==='Assignee ID'&&str(c.after)===str(user.id)))continue}
  const operation=operationId(e),id=operation?scopeKey(e)+'|'+operation:null;
  let group=id?operations.get(id):groups.at(-1);
  if(group&&(id||legacyCompanion(group,e)))group.events.push(e);
  else{group={operation,row,events:[e]};groups.push(group);if(id)operations.set(id,group)}
 }
 for(const group of groups){
  const {row,events}=group,primary=events.reduce((best,e)=>priority[eventKind(e)]>priority[eventKind(best)]?e:best),kind=eventKind(primary),[title_key,message_key]=describeGroup(user,events,kind);
  notices.push({key:'a:'+primary.id,related_keys:events.map(e=>'a:'+e.id),kind,title_key,message_key,module:row.module,record_id:Number(row.id),external_key:row.external_key,name:row.name,status:row.status,created_at:events[0].created_at});
 }
 const reminders=[];for(const row of current.values()){const c=classify(row.module,row,day),kind=c.overdue?'overdue':c.dueToday?'dueToday':c.upcoming?'upcoming':null;if(!kind)continue;reminders.push({key:'d:'+row.id+':'+c.deadline+':'+kind,kind,module:row.module,record_id:Number(row.id),external_key:row.external_key,name:row.name,status:row.status,deadline:c.deadline})}
 const rank={overdue:0,dueToday:1,upcoming:2};reminders.sort((a,b)=>rank[a.kind]-rank[b.kind]||a.deadline.localeCompare(b.deadline)||a.record_id-b.record_id);
 // Limit each category independently so new events cannot hide all deadline reminders.
 return [...reminders.slice(0,40),...notices.slice(0,60)].slice(0,limit);
}
export async function notificationFeed(db,user,now=Date.now()){
 const scope=noticeScope(user),day=kabulDay(new Date(now)),boundary=cutoff(now),stamp=process.env.DATABASE_URL?boundary:boundary.slice(0,19).replace('T',' ');
 const rows=await db.prepare('SELECT r.id,r.module,r.external_key,r.name,r.status,r.payload,r.assigned_to,r.archived_at FROM records r WHERE r.archived_at IS NULL'+scope.where).all(...scope.args);
 const events=await db.prepare("SELECT a.id,a.record_id,a.actor_id,a.action,a.event_kind,a.change_details,a.created_at FROM audit a JOIN records r ON r.id=a.record_id AND r.module=a.module WHERE r.archived_at IS NULL AND a.created_at>=? AND a.actor_id<>? AND a.event_kind IN ('assignment','status','record','import')"+scope.where+' ORDER BY a.id DESC LIMIT 160').all(stamp,user.id,...scope.args);
 const notices=buildNotices(user,rows,events,day),reads=await db.prepare('SELECT notice_key FROM notification_reads WHERE user_id=? AND read_at>=?').all(user.id,now-60*86400000),read=new Set(reads.map(r=>r.notice_key));
 const items=notices.map(n=>({...n,read:isNoticeRead(n,read)}));return {day,items,unread:items.filter(n=>!n.read).length,limit,recentDays};
}
export async function markNotices(db,user,keys,now=Date.now()){
 if(!Array.isArray(keys)||keys.length>limit||keys.some(k=>!validNoticeKey(k)))throw Object.assign(Error('Invalid notification selection'),{httpStatus:400});
 const feed=await notificationFeed(db,user,now),allowed=new Map(feed.items.flatMap(n=>noticeKeys(n).map(k=>[k,n])));
 if(keys.some(k=>!allowed.has(k)))throw Object.assign(Error('Notifications changed. Refresh and try again.'),{httpStatus:409});
 await db.prepare('DELETE FROM notification_reads WHERE user_id=? AND read_at<?').run(user.id,now-60*86400000);
 for(const key of new Set(keys.flatMap(k=>noticeKeys(allowed.get(k)))))await db.prepare('INSERT INTO notification_reads(user_id,notice_key,read_at) VALUES(?,?,?) ON CONFLICT(user_id,notice_key) DO UPDATE SET read_at=excluded.read_at').run(user.id,key,now);
 return notificationFeed(db,user,now);
}
export const validPushToken=t=>typeof t==='string'&&/^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{10,200}\]$/.test(t);
export const pushEnabled=()=>process.env.HPL_PUSH_ENABLED==='true'&&Boolean(process.env.HPL_EXPO_ACCESS_TOKEN);
export function pushMessage(locale){return {en:'You have new HPL activity. Open the app to review.',fa:'فعالیت جدید در HPL. برای بررسی برنامه را باز کنید.',ps:'په HPL کې نوی فعالیت. د کتلو لپاره اپ خلاص کړئ.'}[locale]||'You have new HPL activity. Open the app to review.'}
export function pushPayload(token,locale){return {to:token,title:'HPL',body:pushMessage(locale),channelId:'fieldops-activity',sound:'default',ttl:3600,data:{screen:'notifications'}}}
export function unseenKeys(items,seen){const old=new Set(seen);return items.filter(n=>!n.read&&!noticeKeys(n).some(k=>old.has(k))).map(n=>n.key)}
