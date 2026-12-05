export const modules = {
 operations:{label:'Field Operations',icon:'◈',fields:[['name','Site / task'],['location','Location'],['contact','Contact'],['priority','Priority']],statuses:['Open','Assigned','In progress','Completed']},
 logistics:{label:'Logistics',icon:'↗',fields:[['name','Shipment'],['origin','Origin'],['destination','Destination'],['driver','Driver'],['tracking_reference','Tracking reference'],['expected_date','Expected date'],['field_note','Field note']],statuses:['Pending','In transit','Delivered','Exception']},
 recruitment:{label:'Recruitment',icon:'◇',fields:[['name','Candidate'],['position','Position'],['contact','Contact'],['source','Source'],['interview_date','Interview date'],['note','Note']],statuses:['New','Screening','Interview','Hired','Rejected']},
 inventory:{label:'Inventory',icon:'▣',fields:[['name','Asset'],['serial','Serial number'],['location','Location'],['holder','Holder'],['category','Category'],['acquisition_date','Acquisition date'],['field_note','Field note']],statuses:['Available','Assigned','Maintenance','Retired']},
 support:{label:'Customer Support',icon:'◎',fields:[['name','Case / customer'],['contact','Contact'],['channel','Channel'],['description','Description'],['priority','Priority'],['field_note','Field note']],statuses:['Open','Investigating','Resolved','Closed']}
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
