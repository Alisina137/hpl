export const modules = {
 operations:{label:'Field Operations',icon:'◈',fields:[['name','Site / task'],['location','Location'],['contact','Contact'],['priority','Priority'],['description','Task description'],['planned_date','Planned date'],['task_type','Task type'],['site_access','Site access instructions'],['safety_note','Safety instructions'],['field_note','Field note']],statuses:['Open','Assigned','In progress','Completed']},
 logistics:{label:'Logistics',icon:'↗',fields:[['name','Shipment'],['origin','Origin'],['destination','Destination'],['driver','Driver'],['tracking_reference','Tracking reference'],['expected_date','Expected date'],['transport_mode','Transport mode'],['dispatch_date','Dispatch date'],['delivery_note','Delivery instructions'],['field_note','Field note']],statuses:['Pending','In transit','Delivered','Exception']},
 recruitment:{label:'Recruitment',icon:'◇',fields:[['name','Candidate'],['position','Position'],['contact','Contact'],['source','Source'],['interview_date','Interview date'],['note','Note'],['employment_type','Employment type'],['application_date','Application date'],['interview_note','Interview notes'],['field_note','Field note']],statuses:['New','Screening','Interview','Hired','Rejected']},
 inventory:{label:'Inventory',icon:'▣',fields:[['name','Asset'],['serial','Serial number'],['location','Location'],['holder','Holder'],['category','Category'],['acquisition_date','Acquisition date'],['asset_model','Asset model'],['asset_condition','Asset condition'],['maintenance_due','Maintenance due date'],['field_note','Field note']],statuses:['Available','Assigned','Maintenance','Retired']},
 support:{label:'Customer Support',icon:'◎',fields:[['name','Case / customer'],['contact','Contact'],['channel','Channel'],['description','Description'],['priority','Priority'],['case_category','Case category'],['resolution_due','Resolution due date'],['resolution_note','Resolution notes'],['field_note','Field note']],statuses:['Open','Investigating','Resolved','Closed']}
};
export const keys=Object.keys(modules);

// Forward and manager-only recovery transitions. Keep legacy status strings stable.
const forward={
 operations:{Open:['Assigned'],Assigned:['In progress'],'In progress':['Completed']},
 logistics:{Pending:['In transit','Exception'],'In transit':['Delivered','Exception']},
 recruitment:{New:['Screening','Rejected'],Screening:['Interview','Rejected'],Interview:['Hired','Rejected']},
 inventory:{Available:['Assigned'],Assigned:['Maintenance'],Maintenance:['Available','Retired']},
 support:{Open:['Investigating'],Investigating:['Resolved'],Resolved:['Closed']}
};
const recovery={
 operations:{Assigned:['Open'],'In progress':['Assigned'],Completed:['In progress']},
 logistics:{'In transit':['Pending'],Delivered:['In transit'],Exception:['In transit']},
 recruitment:{Screening:['New'],Interview:['Screening'],Hired:['Interview']},
 inventory:{Assigned:['Available'],Maintenance:['Assigned'],Retired:['Maintenance']},
 support:{Investigating:['Open'],Resolved:['Investigating'],Closed:['Resolved']}
};
const restricted=new Set(['Hired','Rejected','Retired','Closed']);
export function statusChoices(module,status,role){
 const next=(forward[module]?.[status]||[]).filter(value=>role!=='employee'||!restricted.has(value));
 return role==='employee'?next:[...new Set([...next,...(recovery[module]?.[status]||[])])];
}
export function requiresReason(module,from,to){
 return (recovery[module]?.[from]||[]).includes(to)&&!(forward[module]?.[from]||[]).includes(to);
}

export const requiredFields={
 operations:['location','description'],
 logistics:['origin','destination'],
 recruitment:['position','contact'],
 inventory:['serial','location'],
 support:['channel','description']
};
export const fieldOptions={priority:['Low','Normal','High'],channel:['Email','Phone','In person','Web','Chat','Other'],task_type:["Site visit","Inspection","Service task","Other"],transport_mode:["Road","Air","Rail","Other"],employment_type:["Full-time","Part-time","Contract","Internship"],asset_condition:["Good","Fair","Damaged","Needs inspection"],case_category:["General inquiry","Technical issue","Billing issue","Complaint","Other"]};
export const nameLabels={operations:'Task title',logistics:'Shipment name',recruitment:'Candidate name',inventory:'Asset name',support:'Case subject'};
export const multilineFields=['description','field_note','note','site_access','safety_note','delivery_note','interview_note','resolution_note'];
export const dateFields=['planned_date','expected_date','interview_date','acquisition_date','dispatch_date','application_date','maintenance_due','resolution_due'];
export const normalizeSerial=value=>String(value??'').trim().toLowerCase();
