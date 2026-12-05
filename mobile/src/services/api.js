import {http} from '../../http.js';
// Keep network details out of view components; no automatic retry of writes.
export function apiUrl(server,path){return server.replace(/\/$/,'')+'/api'+path}
export async function requestApi(server,path,method='GET',body,credential=''){
 const {data}=await http(apiUrl(server,path),{method,headers:{'Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return data;
}
export function recordListPath(module,{search='',status='',tab='records',page=1,metric=''}={}){
 return '/'+module+(metric?'/dashboard-records?metric='+encodeURIComponent(metric)+'&q=':'/records?q=')+encodeURIComponent(search)+'&status='+encodeURIComponent(status)+'&assignment='+(tab==='mine'?'mine':'all')+'&page='+page;
}

// Phase 6D uses an opt-in mobile endpoint, leaving legacy/web list contracts intact.
export function mobileRecordListPath(module,{search='',status='',assignment='all',page=1,metric='',sort='recent',fieldValue='',archive='active',date=''}={}){
 const params={q:search,status,assignment,page,metric,sort,fieldValue,archive,date};return '/'+module+'/mobile-records?'+Object.entries(params).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
}
