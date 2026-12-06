import {http} from '../../http.js';
// Keep network details out of view components; no automatic retry of writes.
export function apiUrl(server,path){return server.replace(/\/$/,'')+'/api'+path}
export async function requestApi(server,path,method='GET',body,credential='',signal){
 const {data}=await http(apiUrl(server,path),{method,signal,headers:{'Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return data;
}
export function recordListPath(module,{search='',status='',tab='records',page=1,metric=''}={}){
 return '/'+module+(metric?'/dashboard-records?metric='+encodeURIComponent(metric)+'&q=':'/records?q=')+encodeURIComponent(search)+'&status='+encodeURIComponent(status)+'&assignment='+(tab==='mine'?'mine':'all')+'&page='+page;
}

// Phase 6D uses an opt-in mobile endpoint, leaving legacy/web list contracts intact.
export function mobileRecordListPath(module,{search='',status='',assignment='all',page=1,metric='',sort='recent',fieldValue='',archive='active',date='',assigneeId='',browse=false}={}){
 const params={q:search,status,assignment,page,metric,sort,fieldValue,archive,date,...(assigneeId?{assigneeId}:{}),...(browse?{view:'records'}:{})};return '/'+module+'/mobile-records?'+Object.entries(params).map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
}

export async function requestCsv(server,path,credential){const {data,headers}=await http(apiUrl(server,path),{method:'GET',headers:{Authorization:'Bearer '+credential,Accept:'text/csv'}},'text',60000);if(!/^text\/csv(?:;|$)/i.test(headers.get('Content-Type')||''))throw Object.assign(Error('Unexpected CSV response'),{code:'INVALID_RESPONSE'});const bom=path.includes('/import/history/')||!/([?&])bom=0(?:&|$)/.test(path);return {csv:bom&&!data.startsWith('\uFEFF')?'\uFEFF'+data:data,count:headers.get('X-Export-Count')}}
