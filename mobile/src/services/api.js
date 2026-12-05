import {http} from '../../http.js';
// Keep network details out of view components; no automatic retry of writes.
export function apiUrl(server,path){return server.replace(/\/$/,'')+'/api'+path}
export async function requestApi(server,path,method='GET',body,credential=''){
 const {data}=await http(apiUrl(server,path),{method,headers:{'Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},...(body?{body:JSON.stringify(body)}:{})});
 return data;
}
export function recordListPath(module,{search='',status='',tab='records',page=1}={}){
 return '/'+module+'/records?q='+encodeURIComponent(search)+'&status='+encodeURIComponent(status)+'&assignment='+(tab==='mine'?'mine':'all')+'&page='+page;
}
