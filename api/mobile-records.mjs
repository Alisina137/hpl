import {recordLayouts,recordSorts,matchesRecord} from '../mobile/src/features/records/model.js';
import {recordFilters} from './record-filters.mjs';
import {classify,dashboardFilters} from './mobile-dashboard.mjs';
const orders=Object.freeze({recent:'updated_at DESC,id DESC',oldest:'updated_at ASC,id ASC',name:'LOWER(name) ASC,id ASC'});
export function mobileRecordQuery(module,query,user){
 if(!Object.hasOwn(recordLayouts,module))throw Error('Unknown workspace');
 const q=query.q??'',fieldValue=query.fieldValue??'',metric=query.metric??'',sort=query.sort??'recent',assignment=query.assignment??'all',archive=query.archive??'active';
 if([q,fieldValue,metric,sort,assignment,archive].some(v=>typeof v!=='string')||q.length>100||fieldValue.length>100||!recordSorts.some(([key])=>key===sort)||metric&&!dashboardFilters.includes(metric))throw Error('Invalid record filters');
 const config=recordLayouts[module].filter;
 if(fieldValue&&config.options&&!config.options.includes(fieldValue))throw Error('Invalid record filters');
 // Preserve dashboard scope even if the caller requests a broader assignment.
 const scopedAssignment=metric&&user.role==='employee'?'mine':assignment;
 const selection=recordFilters(module,{...query,q:'',archive:metric?'active':archive,assignment:scopedAssignment},user);
 const page=Math.min(1000,Math.max(1,Number.parseInt(query.page,10)||1));
 return {...selection,q,fieldValue,metric,order:orders[sort],page,scan:!!(q.trim()||fieldValue.trim()||metric)};
}
export function filterMobileRows(module,rows,query,day){return rows.filter(row=>matchesRecord(module,row,query.q,query.fieldValue)&&(!query.metric||classify(module,row,day)[query.metric]))}
