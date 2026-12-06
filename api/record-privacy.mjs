import {modules,statusChoices,requiresReason} from './modules.mjs';
// Department browsing is intentionally retained, with a minimal projection.
// Never grant access based on an untrusted client filter or role string.
const browseFields=Object.freeze({
 operations:['location','planned_date','priority'],
 logistics:['origin','destination','expected_date'],
 recruitment:['position'],
 inventory:['category','location','acquisition_date'],
 support:['channel','priority']
});
export const privateNames=module=>module==='recruitment'||module==='support';
export function restrictedRecord(row,user){
 return user.role==='employee'&&(row.assigned_to==null||String(row.assigned_to)!==String(user.id)||!!row.archived_at);
}
export function projectedRecord(row,user){
 const restricted=restrictedRecord(row,user),payload=typeof row.payload==='string'?JSON.parse(row.payload):row.payload||{};
 if(!restricted)return {...row,payload};
 const visible=Object.fromEntries((browseFields[row.module]||[]).filter(k=>Object.hasOwn(payload,k)).map(k=>[k,payload[k]]));
 // Explicit response shape prevents new internal columns from becoming public.
 return {id:row.id,module:row.module,external_key:row.external_key,name:privateNames(row.module)?row.external_key:row.name,status:row.status,assigned_to:row.assigned_to,created_at:row.created_at,updated_at:row.updated_at,version:row.version,archived_at:row.archived_at,payload:visible,privacyRestricted:true};
}
export function recordView(row,module,user){
 const view=projectedRecord(row,user),allowed=row.archived_at||restrictedRecord(row,user)?[]:statusChoices(module,row.status,user.role);
 return {...view,version:Number(row.version),allowed_statuses:allowed,reason_statuses:allowed.filter(next=>requiresReason(module,row.status,next))};
}
