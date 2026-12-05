export const metricLabels=Object.freeze({all:'Total records',assigned:'Assigned records',unassigned:'Unassigned',outstanding:'Outstanding',finished:'Finished records',inProgress:'In progress',dueToday:'Due today',overdue:'Overdue',upcoming:'Next 7 days',attention:'Needs attention'});
export const metricTone=Object.freeze({all:'neutral',assigned:'assigned',unassigned:'progress',outstanding:'neutral',finished:'success',inProgress:'progress',dueToday:'progress',overdue:'danger',upcoming:'assigned',attention:'danger'});
export function dashboardKeys(role,hasDeadlines){
 if(role==='employee')return ['all','outstanding','inProgress','finished',...(hasDeadlines?['dueToday','overdue','upcoming']:[]),'attention'];
 if(role==='manager')return ['all','assigned','unassigned','outstanding','finished','attention',...(hasDeadlines?['dueToday','overdue','upcoming']:[])];
 return ['all','assigned','unassigned','outstanding','finished','attention','dueToday','overdue'];
}
export function percent(value,total){return total>0?Math.max(0,Math.min(100,Math.round(100*value/total))):0}
