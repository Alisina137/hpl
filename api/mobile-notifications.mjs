import {classify,kabulDay} from './mobile-dashboard.mjs';
import {modules} from './modules.mjs';
const recentDays=14,limit=100;
const cutoff=now=>new Date(now-recentDays*86400000).toISOString();
const str=v=>String(v??'');
export const validNoticeKey=k=>typeof k==='string'&&(/^(a:[1-9][0-9]{0,15}|d:[1-9][0-9]{0,15}:\d{4}-\d{2}-\d{2}:(dueToday|overdue|upcoming))$/).test(k);
export function noticeScope(user){if(user.role==='admin')return {where:'',args:[]};if(!Object.hasOwn(modules,user.module))throw Error('Invalid notification scope');return {where:' AND r.module=?'+(user.role==='employee'?' AND r.assigned_to=?':''),args:[user.module,...(user.role==='employee'?[user.id]:[])]}}
export function buildNotices(user,rows,events,day){
 const notices=[],current=new Map(rows.filter(r=>!r.archived_at&&(user.role==='admin'||r.module===user.module)&&(user.role!=='employee'||str(r.assigned_to)===str(user.id))).map(r=>[str(r.id),r]));
 for(const e of events){const row=current.get(str(e.record_id));if(!row||str(e.actor_id)===str(user.id))continue;
  let kind=e.event_kind==='assignment'?'assignment':e.event_kind==='status'?'status':e.event_kind==='record'||e.event_kind==='import'?'record':null;
  if(!kind)continue;
  if(kind==='assignment'&&user.role==='employee'){let changes;try{changes=JSON.parse(e.change_details||'{}').changes}catch{}if(!Array.isArray(changes)||!changes.some(c=>c.field==='Assignee ID'&&str(c.after)===str(user.id)))continue}
  notices.push({key:'a:'+e.id,kind,module:row.module,record_id:Number(row.id),external_key:row.external_key,name:row.name,status:row.status,created_at:e.created_at});
 }
 const reminders=[];for(const row of current.values()){const c=classify(row.module,row,day),kind=c.overdue?'overdue':c.dueToday?'dueToday':c.upcoming?'upcoming':null;if(!kind)continue;reminders.push({key:'d:'+row.id+':'+c.deadline+':'+kind,kind,module:row.module,record_id:Number(row.id),external_key:row.external_key,name:row.name,status:row.status,deadline:c.deadline})}
 const rank={overdue:0,dueToday:1,upcoming:2};reminders.sort((a,b)=>rank[a.kind]-rank[b.kind]||a.deadline.localeCompare(b.deadline)||a.record_id-b.record_id);
 // Limit each category independently so new events cannot hide all deadline reminders.
 return [...reminders.slice(0,40),...notices.slice(0,60)].slice(0,limit);
}
export async function notificationFeed(db,user,now=Date.now()){
 const scope=noticeScope(user),day=kabulDay(new Date(now)),boundary=cutoff(now),stamp=process.env.DATABASE_URL?boundary:boundary.slice(0,19).replace('T',' ');
 const rows=await db.prepare('SELECT r.id,r.module,r.external_key,r.name,r.status,r.payload,r.assigned_to,r.archived_at FROM records r WHERE r.archived_at IS NULL'+scope.where).all(...scope.args);
 const events=await db.prepare("SELECT a.id,a.record_id,a.actor_id,a.event_kind,a.change_details,a.created_at FROM audit a JOIN records r ON r.id=a.record_id AND r.module=a.module WHERE r.archived_at IS NULL AND a.created_at>=? AND a.actor_id<>? AND a.event_kind IN ('assignment','status','record','import')"+scope.where+' ORDER BY a.id DESC LIMIT 160').all(stamp,user.id,...scope.args);
 const notices=buildNotices(user,rows,events,day),reads=await db.prepare('SELECT notice_key FROM notification_reads WHERE user_id=? AND read_at>=?').all(user.id,now-60*86400000),read=new Set(reads.map(r=>r.notice_key));
 const items=notices.map(n=>({...n,read:read.has(n.key)}));return {day,items,unread:items.filter(n=>!n.read).length,limit,recentDays};
}
export async function markNotices(db,user,keys,now=Date.now()){
 if(!Array.isArray(keys)||keys.length>limit||keys.some(k=>!validNoticeKey(k)))throw Object.assign(Error('Invalid notification selection'),{httpStatus:400});
 const feed=await notificationFeed(db,user,now),allowed=new Set(feed.items.map(n=>n.key));
 if(keys.some(k=>!allowed.has(k)))throw Object.assign(Error('Notifications changed. Refresh and try again.'),{httpStatus:409});
 await db.prepare('DELETE FROM notification_reads WHERE user_id=? AND read_at<?').run(user.id,now-60*86400000);
 for(const key of new Set(keys))await db.prepare('INSERT INTO notification_reads(user_id,notice_key,read_at) VALUES(?,?,?) ON CONFLICT(user_id,notice_key) DO UPDATE SET read_at=excluded.read_at').run(user.id,key,now);
 return notificationFeed(db,user,now);
}
export const validPushToken=t=>typeof t==='string'&&/^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]{10,200}\]$/.test(t);
export const pushEnabled=()=>process.env.HPL_PUSH_ENABLED==='true'&&Boolean(process.env.HPL_EXPO_ACCESS_TOKEN);
export function pushMessage(locale){return {en:'You have new FieldOps activity. Open the app to review.',fa:'فعالیت جدید در FieldOps. برای بررسی برنامه را باز کنید.',ps:'په FieldOps کې نوی فعالیت. د کتلو لپاره اپ خلاص کړئ.'}[locale]||'You have new FieldOps activity. Open the app to review.'}
export function pushPayload(token,locale){return {to:token,title:'FieldOps Suite',body:pushMessage(locale),channelId:'fieldops-activity',sound:'default',ttl:3600,data:{screen:'notifications'}}}
export function unseenKeys(items,seen){const old=new Set(seen);return items.filter(n=>!n.read&&!old.has(n.key)).map(n=>n.key)}
