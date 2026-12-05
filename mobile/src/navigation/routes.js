const tab=(key,label,icon)=>Object.freeze({key,label,icon});
const home=tab('home','Home','home'),records=tab('records','Records','records'),profile=tab('profile','Profile','profile'),team=tab('team','Team','team'),activity=tab('activity','Activity','activity');
const routes=Object.freeze({
 employee:Object.freeze([home,tab('mine','My work','work'),records,profile]),
 manager:Object.freeze([home,records,team,activity,profile]),
 admin:Object.freeze([tab('overview','Overview','overview'),tab('workspaces','Workspaces','workspaces'),team,activity,profile])
});
export function tabsFor(role){return Object.hasOwn(routes,role)?routes[role]:[]}
export function startTab(role){return tabsFor(role)[0]?.key||null}
export function canNavigate(role,key){return tabsFor(role).some(route=>route.key===key)}
export function isRecordRoute(tab,workspaceOpen){return tab==='mine'||tab==='records'||tab==='workspaces'&&workspaceOpen}
export function backDestination(role,tab,workspaceOpen){if(role==='admin'&&tab==='workspaces'&&workspaceOpen)return {tab,workspaceOpen:false};const start=startTab(role);return start&&tab!==start?{tab:start,workspaceOpen:false}:null}
