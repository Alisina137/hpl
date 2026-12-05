import {modules} from './modules.js';
import {tones} from '../theme/tokens.js';
const statuses=Object.freeze({
 Open:'neutral',Pending:'neutral',New:'neutral',
 Assigned:'assigned',Screening:'assigned',Interview:'assigned',
 'In progress':'progress','In transit':'progress',Maintenance:'progress',Investigating:'progress',
 Completed:'success',Delivered:'success',Hired:'success',Available:'success',Resolved:'success',Closed:'success',
 Exception:'danger',Rejected:'danger',Retired:'archived'
});
export function statusTone(status,archived=false){return archived?'archived':Object.hasOwn(statuses,status)?statuses[status]:'neutral'}
export function statusColors(status,archived=false){return tones[statusTone(status,archived)]}
export function fieldLabel(module,key){return modules[module]?.fields.find(([name])=>name===key)?.[1]||key.replaceAll('_',' ').replace(/^./,s=>s.toUpperCase())}
export function canUpdateRecord(user,record){return !!user&&!!record&&!record.archived_at&&(user.role==='admin'||(user.module===record.module&&(user.role==='manager'||(user.role==='employee'&&record.assigned_to!=null&&String(record.assigned_to)===String(user.id)))))}
export function isDirty(record,status,note,reason){return !!record&&(status!==record.status||note!==(record.payload?.field_note||'')||!!reason)}
export function canSaveUpdate(record,status,note,reason,busy,stale){
 if(!record||busy||stale)return false;
 return (status!==record.status||note!==(record.payload?.field_note||''))&&(status===record.status||(record.allowed_statuses||[]).includes(status))&&(!record.reason_statuses?.includes(status)||!!reason.trim());
}
