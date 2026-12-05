export const modules = {
 operations:{label:'Field Operations',icon:'◈',fields:[['name','Site / task'],['location','Location'],['contact','Contact'],['priority','Priority']],statuses:['Open','Assigned','In progress','Completed']},
 logistics:{label:'Logistics',icon:'↗',fields:[['name','Shipment'],['origin','Origin'],['destination','Destination'],['driver','Driver']],statuses:['Pending','In transit','Delivered','Exception']},
 recruitment:{label:'Recruitment',icon:'◇',fields:[['name','Candidate'],['position','Position'],['contact','Contact'],['source','Source']],statuses:['New','Screening','Interview','Hired']},
 inventory:{label:'Inventory',icon:'▣',fields:[['name','Asset'],['serial','Serial number'],['location','Location'],['holder','Assigned to']],statuses:['Available','Assigned','Maintenance','Retired']},
 support:{label:'Customer Support',icon:'◎',fields:[['name','Case / customer'],['contact','Contact'],['channel','Channel'],['description','Description']],statuses:['Open','Investigating','Resolved','Closed']}
};
export const keys=Object.keys(modules);
