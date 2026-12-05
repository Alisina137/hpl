import {scheduleFields,isIsoDay,isMonth} from '../mobile/src/features/records/calendar-model.js';
import {recordFilters} from './record-filters.mjs';
import {classify} from './mobile-dashboard.mjs';
export function calendarQuery(module,query,user){
 if(!Object.hasOwn(scheduleFields,module)||!isMonth(query.month))throw Error('Invalid calendar month or workspace');
 return {...recordFilters(module,{archive:'active',assignment:user.role==='employee'?'mine':'all'},user),month:query.month};
}
export function monthSchedule(module,rows,month,day){
 const days={};
 for(const row of rows){if(row.archived_at)continue;const c=classify(module,row,day),date=c.deadline;if(!date||!date.startsWith(month+'-'))continue;
 const bucket=days[date]??={total:0,outstanding:0,finished:0};bucket.total++;if(c.finished)bucket.finished++;else bucket.outstanding++;
 }
 return {month,day,days};
}
export function matchesSchedule(module,row,date){if(!date)return true;const p=typeof row.payload==='string'?JSON.parse(row.payload):row.payload||{};return isIsoDay(date)&&p[scheduleFields[module]]===date}
