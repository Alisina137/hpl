export function needsWorkspaceSummary(tab,metric,options){return tab!=='mine'&&!metric&&!options.assigneeId&&options.archive==='active'}
import {isAccessFailure} from './request-state.js';
export {isAccessFailure} from './request-state.js';
export function remoteSnapshot(state,path,revision,retain=true){
 if(state.path!==path)return {path,revision,data:null,error:'',loading:true};
 if(Object.is(state.revision,revision))return state;
 return {path,revision,data:retain?state.data:null,error:'',loading:true};
}
export function remoteFailure(old,path,revision,error,retain=true){return {path,revision,data:retain&&old.path===path&&!isAccessFailure(error.status)?old.data:null,error:error.message||'Request failed',loading:false}}
