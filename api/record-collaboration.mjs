import {appendAudit} from './audit.mjs';
const error=(message,status=400)=>Object.assign(Error(message),{httpStatus:status});
const actions=Object.freeze({comment:'workflow comment',request:'review requested',approve:'review approved',reject:'review changes requested'});
const reviewActions=[actions.request,actions.approve,actions.reject];
const same=(a,b)=>String(a??'')===String(b??'');
function meta(row){try{const d=JSON.parse(row.change_details);return d&&typeof d==='object'?d:{}}catch{return {}}}
function visible(row,record,user){return user.role!=='employee'||same(meta(row).workflowAssignee,user.id)&&same(record.assigned_to,user.id)}
function eventView(row,user){const d=meta(row);return {id:String(row.id),action:row.action,note:typeof d.workflowNote==='string'?d.workflowNote:'',version:Number(d.workflowVersion),actor:user.role==='employee'?(same(row.actor_id,user.id)?'You':'Staff member'):(row.actor_name||'Staff member'),created_at:row.created_at}}
async function currentReview(db,record){
 const row=await db.prepare('SELECT id,actor_id,actor_name,action,change_details,created_at FROM audit WHERE module=? AND record_id=? AND action IN (?,?,?) ORDER BY id DESC LIMIT 1').get(record.module,record.id,...reviewActions);
 return row&&Number(meta(row).workflowVersion)===Number(record.version)&&same(meta(row).workflowAssignee,record.assigned_to)?row:null;
}
export async function collaboration(db,record,user){
 const review=await currentReview(db,record);
 const rows=await db.prepare('SELECT id,actor_id,actor_name,action,change_details,created_at FROM audit WHERE module=? AND record_id=? AND action IN (?,?,?,?) ORDER BY id DESC LIMIT 100').all(record.module,record.id,...Object.values(actions));
 return {version:Number(record.version),canWrite:!record.archived_at,canRequest:user.role==='employee'&&!record.archived_at&&(!review||review.action===actions.reject),canDecide:user.role!=='employee'&&!record.archived_at&&review?.action===actions.request,review:review&&visible(review,record,user)?eventView(review,user):null,events:rows.filter(row=>visible(row,record,user)).map(row=>eventView(row,user)),limit:100};
}
export async function addCollaboration(db,record,user,body){
 if(!body||typeof body!=='object'||Array.isArray(body)||!Object.hasOwn(actions,body.action)||!Number.isInteger(body.version)||body.version<1)throw error('Invalid workflow request');
 if(body.version!==Number(record.version))throw error('Record changed. Reload before continuing.',409);
 if(record.archived_at)throw error('Archived records are read-only until restored.',409);
 const action=body.action,note=body.note??'';
 if(typeof note!=='string'||note.trim().length>500||note.includes('\0')||(['comment','reject'].includes(action)&&!note.trim()))throw error('Enter a valid note (1–500 characters).');
 const review=await currentReview(db,record);
 if(action==='request'){
  if(user.role!=='employee'||!same(record.assigned_to,user.id))throw error('Assigned employee access required',403);
  if(review&&review.action!==actions.reject)throw error('Review already requested or decided. Refresh the record.',409);
 }
 if(action==='approve'||action==='reject'){
  if(user.role==='employee')throw error('Manager access required',403);
  if(!review||review.action!==actions.request||!same(body.reviewId,review.id))throw error('Review changed. Refresh and try again.',409);
 }
 await appendAudit(db,{module:record.module,recordId:record.id,actorId:user.id,action:actions[action],kind:'record',details:{workflowVersion:Number(record.version),workflowAssignee:record.assigned_to==null?null:String(record.assigned_to),workflowNote:note.trim(),...(action==='approve'||action==='reject'?{workflowRequestId:String(review.id)}:{})}});
 return collaboration(db,record,user);
}
