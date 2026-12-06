import {randomUUID} from 'node:crypto';
import {modules,fieldOptions} from './modules.mjs';
export const auditKinds=['record','status','assignment','archive','import','export','account','other'];
export const kindSQL="COALESCE(audit.event_kind,CASE WHEN audit.action LIKE 'account %' THEN 'account' WHEN audit.action LIKE 'export records%' THEN 'export' WHEN audit.action LIKE 'import %' THEN 'import' WHEN audit.action LIKE 'status:%' THEN 'status' WHEN audit.action LIKE 'assigned%' OR audit.action LIKE 'unassigned%' THEN 'assignment' WHEN audit.action LIKE 'archived%' OR audit.action='restored' THEN 'archive' WHEN audit.action IN ('created','updated','field note updated') THEN 'record' ELSE 'other' END)";
const val=v=>v==null?null:typeof v==='number'||typeof v==='boolean'?v:String(v);
const equal=(a,b)=>String(a??'')===String(b??'');
export function diff(field,before,after){return {field,before:val(before),after:val(after)}}
function payload(row){return typeof row?.payload==='string'?JSON.parse(row.payload):row?.payload||{}}
export function recordChanges(module,before,after){
 const out=[],old=payload(before),next=payload(after);
 for(const [field,label] of modules[module].fields){
  const a=field==='name'?before?.name:old[field],b=field==='name'?after?.name:next[field];
  if(equal(a,b))continue;
  const choices=fieldOptions[field],safe=choices&&[a,b].every(v=>!v||choices.includes(v))||field.endsWith('_date')&&[a,b].every(v=>!v||/^\d{4}-\d{2}-\d{2}$/.test(String(v)));
  out.push(safe?diff(label,a,b):{field:label,private:true});
 }
 if(!equal(before?.status,after?.status))out.push(diff('Status',before?.status,after?.status));
 return out;
}
export function accountChanges(details){
 if(details.before&&typeof details.before==='object'&&details.after&&typeof details.after==='object')return ['role','module','active'].filter(k=>!equal(details.before[k],details.after[k])).map(k=>diff(({role:'Role',module:'Workspace',active:'Active'})[k],details.before[k],details.after[k]));
 return [];
}
export async function appendAudit(db,{module,recordId=null,actorId,action,kind,details={}}){
 const actor=await db.prepare('SELECT name,role FROM users WHERE id=?').get(actorId);
 if(!actor)throw Error('Audit actor unavailable');
 await db.prepare('INSERT INTO audit(module,record_id,actor_id,action,event_kind,change_details,actor_name,actor_role) VALUES(?,?,?,?,?,?,?,?)').run(module,recordId,actorId,action,kind,JSON.stringify({...details,notificationOperationId:details.notificationOperationId??randomUUID()}),actor.name,actor.role);
}
function safeAction(action,module){
 const text=String(action||'');
 if(text.startsWith('status: ')){const pair=text.slice(8).split(' — ')[0].split(' → ');return pair.length===2&&pair.every(v=>modules[module]?.statuses.includes(v))?'status: '+pair.join(' → '):'status changed'}
 if(text.startsWith('account '))return text.split(' — ')[0];
 for(const prefix of ['export records','import completed','import updated','import created','unassigned','assigned','archived'])if(text.startsWith(prefix))return prefix;
 return ['created','updated','restored','field note updated','attachment added','attachment removed','workflow comment','review requested','review approved','review changes requested'].includes(text)?text:'recorded activity';
}
function parseDetails(value){try{const d=JSON.parse(value);return d&&typeof d==='object'&&!Array.isArray(d)?d:{}}catch{return {}}}
export function auditView(row,user){
 const employee=user.role==='employee',self=String(row.actor_id)===String(user.id),details=parseDetails(row.change_details),kind=row.kind||row.event_kind||'other';
 const changes=Array.isArray(details.changes)?details.changes:[];
 const visibleChanges=employee?changes.filter(c=>['Status','Archived'].includes(c.field)):changes;
 const meta=employee?{}:Object.fromEntries(['accountId','jobId','count','inserted','updated','unchanged','rejected','superseded','format','archive','status','assignment','searchApplied','bom','columnCount','releasedAssignments','passwordReset','reasonRecorded'].filter(k=>Object.hasOwn(details,k)).map(k=>[k,details[k]]));
 return {id:Number(row.id),module:row.module,record_id:row.record_id==null?null:Number(row.record_id),external_key:row.external_key??null,kind,action:safeAction(row.action,row.module),actor:employee?(self?'You':'Staff member'):(row.actor_name||row.actor),actor_id:employee?null:row.actor_id,actor_role:employee?null:row.actor_role??null,actor_snapshot:employee?false:row.actor_name!=null,created_at:row.created_at,changes:visibleChanges,meta,legacy:row.change_details==null};
}
export function auditDate(value,end=false){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Use a valid date (YYYY-MM-DD)');
 const base=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(base.getTime())||base.toISOString().slice(0,10)!==value)throw Error('Invalid date');
 return new Date(base.getTime()-270*60000+(end?86400000:0)).toISOString();
}

// Match the audited subject, not the actor. Legacy events without a structured subject are omitted.
export function accountSubjectMatches(row,id){const d=parseDetails(row.change_details);return String(d.accountId??'')===String(id)}
