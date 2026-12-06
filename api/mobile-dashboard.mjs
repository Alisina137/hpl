import {modules} from './modules.mjs';
export const deadlineFields=Object.freeze({operations:'planned_date',logistics:'expected_date',recruitment:'interview_date'});
export const finishedStatuses={operations:['Completed'],logistics:['Delivered'],recruitment:['Hired','Rejected'],inventory:['Retired'],support:['Resolved','Closed']};
export const progressingStatuses={operations:['In progress'],logistics:['In transit'],recruitment:['Screening','Interview'],inventory:['Assigned','Maintenance'],support:['Investigating']};
export const dashboardFilters=Object.freeze(['all','assigned','unassigned','outstanding','finished','inProgress','dueToday','overdue','upcoming','attention']);
const kabulDateFormatter=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kabul',year:'numeric',month:'2-digit',day:'2-digit'});
export function kabulDay(now=new Date()){
 const p=Object.fromEntries(kabulDateFormatter.formatToParts(now).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day;
}
function daysAfter(day,n){return new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10)}
function validDate(value){if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return null;const d=new Date(value+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value?value:null}
export function classify(module,row,day){
 const payload=typeof row.payload==='string'?JSON.parse(row.payload):row.payload||{};
 const done=finishedStatuses[module].includes(row.status),active=!done,deadline=validDate(payload[deadlineFields[module]]);
 const dueToday=active&&deadline===day,overdue=active&&!!deadline&&deadline<day,upcoming=active&&!!deadline&&deadline>day&&deadline<=daysAfter(day,7);
 return {all:true,assigned:row.assigned_to!=null,unassigned:row.assigned_to==null,outstanding:active,finished:done,inProgress:active&&progressingStatuses[module].includes(row.status),dueToday,overdue,upcoming,attention:active&&(overdue||payload.priority==='High'||row.status==='Exception'||module==='inventory'&&row.status==='Maintenance'),deadline};
}
export function dashboardSummary(module,rows,staff,day){
 const counts=Object.fromEntries(dashboardFilters.map(key=>[key,0])),statuses=Object.fromEntries(modules[module].statuses.map(key=>[key,0])),workload=new Map();
 for(const user of staff||[])if(user.active&&user.role==='employee'&&user.module===module)workload.set(String(user.id),{id:user.id,name:user.name,total:0,outstanding:0});
 const recent=[],attention=[];
 for(const row of rows){
  if(row.archived_at)continue;
  const c=classify(module,row,day);for(const key of dashboardFilters)if(c[key])counts[key]++;
  statuses[row.status]=(statuses[row.status]||0)+1;
  const person=workload.get(String(row.assigned_to));if(person){person.total++;if(c.outstanding)person.outstanding++}
  const brief={id:row.id,module,external_key:row.external_key,name:row.name,status:row.status,deadline:c.deadline,updated_at:row.updated_at};
  if(recent.length<5)recent.push(brief);
  if(c.attention&&attention.length<5)attention.push(brief);
 }
 return {module,counts,statuses,hasDeadlines:Object.hasOwn(deadlineFields,module),staff:staff?{active:staff.filter(u=>u.active&&u.role!=='admin'&&u.module===module).length,employees:workload.size}:null,workload:[...workload.values()].sort((a,b)=>b.outstanding-a.outstanding||String(a.id).localeCompare(String(b.id))).slice(0,8),recent,attention};
}
