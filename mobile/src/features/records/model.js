// Explicit mobile card/search fields; identical semantics on server and client.
export const recordLayouts=Object.freeze({
 operations:{icon:'work',fields:['location','planned_date','priority','task_type'],filter:{key:'priority',label:'Priority',options:['Low','Normal','High']}},
 logistics:{icon:'truck',fields:['origin','destination','expected_date','tracking_reference','driver','transport_mode','dispatch_date'],filter:{key:'driver',label:'Driver'}},
 recruitment:{icon:'team',fields:['position','interview_date','source','employment_type','application_date'],filter:{key:'position',label:'Position'}},
 inventory:{icon:'package',fields:['serial','location','holder','category','acquisition_date','asset_model','asset_condition','maintenance_due'],filter:{key:'category',label:'Category'}},
 support:{icon:'headset',fields:['channel','priority','description','case_category','resolution_due'],filter:{key:'channel',label:'Channel',options:['Email','Phone','In person','Web','Chat','Other']}}
});
export const recordSorts=Object.freeze([['recent','Newest first'],['oldest','Oldest first'],['name','Name A–Z']]);
export const defaultRecordOptions=Object.freeze({assignment:'all',sort:'recent',fieldValue:'',archive:'active',date:'',assigneeId:'',assigneeName:''});
export function cardFields(module,payload={}){return (recordLayouts[module]?.fields||[]).filter(k=>payload[k]!=null&&String(payload[k]).trim()!=='').map(k=>[k,payload[k]])}
export function assignmentChoices(role,tab,metric){if(tab==='mine'||role==='employee'&&metric)return [['mine','Assigned to you']];return [['all','All records'],...(role==='employee'?[['mine','Assigned to you']]:[]),['assigned','Assigned'],['unassigned','Unassigned']]}
export function effectiveAssignment(role,tab,metric,assignment){const choices=assignmentChoices(role,tab,metric);return choices.some(([k])=>k===assignment)?assignment:choices[0][0]}
export function normalizeSearch(value){return String(value??'').normalize('NFKC').trim().toLowerCase()}
export function matchesRecord(module,row,q,fieldValue){const payload=typeof row.payload==='string'?JSON.parse(row.payload):row.payload||{},layout=recordLayouts[module];if(!layout)return false;
 const needle=normalizeSearch(q),filter=normalizeSearch(fieldValue);
 if(needle&&![row.name,row.external_key,...layout.fields.map(key=>payload[key])].some(v=>normalizeSearch(v).includes(needle)))return false;
 if(filter){const actual=normalizeSearch(payload[layout.filter.key]);if(layout.filter.options?actual!==filter:!actual.includes(filter))return false}
 return true;
}
export const recordMessages=Object.freeze({
 'Employee filter':['فیلتر کارمند','د کارکوونکي چاڼ'],'View assigned work':['مشاهده کارهای واگذارشده','سپارل شوې دندې وګورئ'],
 'Filters':['فیلترها','چاڼګرونه'],
 'Sort by':['ترتیب بر اساس','په اساس ترتیب'],
 'Clear filters':['پاک کردن فیلترها','چاڼګرونه پاک کړئ'],
 'Newest first':['تازه‌ترین نخست','نوي لومړی'],
 'Oldest first':['قدیمی‌ترین نخست','زاړه لومړی'],
 'Name A–Z':['ترتیب نام','د نوم ترتیب'],
 'Search name, ID or details':['جستجوی نام، شناسه یا جزئیات','نوم، پېژند یا جزئیات ولټوئ'],
 'Filter value':['مقدار فیلتر','د چاڼګر ارزښت'],
 'Any value':['هر مقدار','هر ارزښت'],
 'No results for these filters':['نتیجه‌ای برای این فیلترها نیست','د دې چاڼګرونو لپاره پایله نشته'],
 'Invalid record filters':['فیلترهای سابقه نامعتبر است','د ریکارډ چاڼګرونه ناسم دي'],
 'Records per page':['سوابق در هر صفحه','په هره پاڼه ریکارډونه']
});
export function recordText(lang,key,fallback){return recordMessages[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??fallback(lang,key)}
