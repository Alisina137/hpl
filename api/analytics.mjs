import {modules,requiredFields} from './modules.mjs';
import {validateRow} from './importer.mjs';
import {classify,kabulDay,dashboardFilters} from './mobile-dashboard.mjs';
export const reportLimit=10000;
export const qualityKeys=['invalid','unassigned','missingDeadline'];
const bad=(message,status=400)=>Object.assign(Error(message),{httpStatus:status});
const shift=(day,n)=>new Date(Date.parse(day+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export function reportQuery(query){const days=query.days??'30',issue=query.issue??'',page=query.page??'1';if(!['7','30','90'].includes(days)||typeof issue!=='string'||issue&&!qualityKeys.includes(issue)||typeof page!=='string'||!(/^[1-9][0-9]{0,3}$/.test(page)))throw bad('Invalid report filters');return {days:Number(days),issue,page:Number(page)}}
function dateOf(value){const s=String(value??'');const parsed=new Date(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(s)?s.replace(' ','T')+'Z':s);return Number.isFinite(parsed.getTime())?kabulDay(parsed):null}
function fresh(){return {total:0,assigned:0,finished:0,overdue:0}}
function accumulate(bucket,c){bucket.total++;if(c.assigned)bucket.assigned++;if(c.finished)bucket.finished++;if(c.overdue)bucket.overdue++}
export function buildReport(module,rows,query,day){
 if(rows.length>reportLimit)throw bad('Report exceeds 10,000 active records. Contact your administrator.',413);
 const from=shift(day,1-query.days),previousFrom=shift(from,-query.days),previousTo=shift(from,-1),current=fresh(),previous=fresh(),counts=Object.fromEntries(dashboardFilters.map(k=>[k,0])),quality=Object.fromEntries(qualityKeys.map(k=>[k,0])),statuses=Object.fromEntries(modules[module].statuses.map(k=>[k,0])),daily=Array.from({length:query.days},(_,i)=>({day:shift(from,i),count:0})),byDay=new Map(daily.map(x=>[x.day,x])),matches=[];
 let undated=0,unknownStatus=0;
 for(const row of rows){if(row.archived_at)continue;let payload,malformed=false;try{payload=typeof row.payload==='string'?JSON.parse(row.payload):row.payload||{};if(!payload||typeof payload!=='object'||Array.isArray(payload))throw Error('Invalid payload')}catch{payload={};malformed=true}const c=classify(module,{...row,payload},day);for(const key of dashboardFilters)if(c[key])counts[key]++;if(Object.hasOwn(statuses,row.status))statuses[row.status]++;else unknownStatus++;
 const created=dateOf(row.created_at);if(created&&created>=from&&created<=day){accumulate(current,c);byDay.get(created).count++}else if(created&&created>=previousFrom&&created<=previousTo)accumulate(previous,c);else if(!created)undated++;
 const issues=[];try{if(malformed)throw Error('Invalid payload');validateRow(module,{...payload,external_key:row.external_key,name:row.name,status:row.status})}catch{issues.push('invalid')}
 if(c.outstanding&&c.unassigned)issues.push('unassigned');if(c.outstanding&&!c.deadline)issues.push('missingDeadline');
 for(const key of issues)quality[key]++;if(query.issue&&issues.includes(query.issue))matches.push({id:Number(row.id),external_key:row.external_key,name:row.name,status:row.status,version:Number(row.version),assigned_to:row.assigned_to==null?null:Number(row.assigned_to),issues});
 }
 return {module,day,from,previousFrom,previousTo,days:query.days,current,previous,counts,statuses,daily,quality,undated,unknownStatus,issue:query.issue,total:matches.length,page:query.page,pageSize:20,records:matches.slice((query.page-1)*20,query.page*20)};
}
