import {recordLayouts,recordSorts,matchesRecord} from '../mobile/src/features/records/model.js';
import {scheduleFields,isIsoDay} from '../mobile/src/features/records/calendar-model.js';
import {matchesSchedule} from './mobile-calendar.mjs';
import {recordFilters} from './record-filters.mjs';
import {classify,dashboardFilters} from './mobile-dashboard.mjs';
const orders=Object.freeze({recent:'updated_at DESC,id DESC',oldest:'updated_at ASC,id ASC',name:'LOWER(name) ASC,id ASC'});
export function mobileRecordQuery(module,query,user){
 if(!Object.hasOwn(recordLayouts,module))throw Error('Unknown workspace');
 const q=query.q??'',fieldValue=query.fieldValue??'',metric=query.metric??'',sort=query.sort??'recent',assignment=query.assignment??'all',archive=query.archive??'active',date=query.date??'';
 if([q,fieldValue,metric,sort,assignment,archive,date].some(v=>typeof v!=='string')||q.length>100||fieldValue.length>100||!recordSorts.some(([key])=>key===sort)||metric&&!dashboardFilters.includes(metric))throw Error('Invalid record filters');
 if(date&&(!Object.hasOwn(scheduleFields,module)||!isIsoDay(date)))throw Error('Invalid record filters');
 const config=recordLayouts[module].filter;
 if(fieldValue&&config.options&&!config.options.includes(fieldValue))throw Error('Invalid record filters');
 // Preserve dashboard scope even if the caller requests a broader assignment.
 const view=query.view??'';
 if(typeof view!=='string'||!['','records'].includes(view))throw Error('Invalid record filters');
 // Explicit Records browse uses the same department read scope as the ordinary
 // unfiltered records endpoint. My Work/dashboard and calendar stay own-only.
 const scopedAssignment=(date||metric&&view!=='records')&&user.role==='employee'?'mine':assignment;
 const selection=recordFilters(module,{...query,q:'',archive:metric||date?'active':archive,assignment:scopedAssignment},user);
 const assigneeId=query.assigneeId??'';
 if(typeof assigneeId!=='string'||assigneeId&&!/^[1-9][0-9]{0,14}$/.test(assigneeId))throw Error('Invalid record filters');
 if(assigneeId){
  if(user.role!=='admin'&&(user.role!=='manager'||user.module!==module))throw Object.assign(Error('Manager access required'),{httpStatus:403});
  selection.where+=' AND assigned_to=?';selection.args.push(Number(assigneeId));
 }
 const page=Math.min(1000,Math.max(1,Number.parseInt(query.page,10)||1));
 return {...selection,q,fieldValue,metric,date,order:orders[sort],page,scan:!!(q.trim()||fieldValue.trim()||metric||date)};
}
export function filterMobileRows(module,rows,query,day){return rows.filter(row=>matchesRecord(module,row,query.q,query.fieldValue)&&matchesSchedule(module,row,query.date)&&(!query.metric||classify(module,row,day)[query.metric]))}
