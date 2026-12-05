// Canonical API display schema mirrored here for Metro compatibility. Tests check equality with api/modules.mjs.
export const modules = {
 operations:{label:'Field Operations',icon:'◈',fields:[['name','Site / task'],['location','Location'],['contact','Contact'],['priority','Priority'],['description','Task description'],['planned_date','Planned date'],['field_note','Field note']],statuses:['Open','Assigned','In progress','Completed']},
 logistics:{label:'Logistics',icon:'↗',fields:[['name','Shipment'],['origin','Origin'],['destination','Destination'],['driver','Driver'],['tracking_reference','Tracking reference'],['expected_date','Expected date'],['field_note','Field note']],statuses:['Pending','In transit','Delivered','Exception']},
 recruitment:{label:'Recruitment',icon:'◇',fields:[['name','Candidate'],['position','Position'],['contact','Contact'],['source','Source'],['interview_date','Interview date'],['note','Note'],['field_note','Field note']],statuses:['New','Screening','Interview','Hired','Rejected']},
 inventory:{label:'Inventory',icon:'▣',fields:[['name','Asset'],['serial','Serial number'],['location','Location'],['holder','Holder'],['category','Category'],['acquisition_date','Acquisition date'],['field_note','Field note']],statuses:['Available','Assigned','Maintenance','Retired']},
 support:{label:'Customer Support',icon:'◎',fields:[['name','Case / customer'],['contact','Contact'],['channel','Channel'],['description','Description'],['priority','Priority'],['field_note','Field note']],statuses:['Open','Investigating','Resolved','Closed']}
};
export const keys=Object.keys(modules);

export const requiredFields={
 operations:['location','description'],
 logistics:['origin','destination'],
 recruitment:['position','contact'],
 inventory:['serial','location'],
 support:['channel','description']
};
export const fieldOptions={priority:['Low','Normal','High'],channel:['Email','Phone','In person','Web','Chat','Other']};
export const nameLabels={operations:'Task title',logistics:'Shipment name',recruitment:'Candidate name',inventory:'Asset name',support:'Case subject'};
export const multilineFields=['description','field_note','note'];
export const dateFields=['planned_date','expected_date','interview_date','acquisition_date'];
