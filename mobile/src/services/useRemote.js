import {useEffect,useRef,useState} from 'react';
import {remoteSnapshot,remoteFailure} from './route-loading-model';
export function useRemote(path,call,revision=0,{retainOnError=true}={}){
 const latest=useRef(call);latest.current=call;
 const [state,setState]=useState({path:null,revision:null,data:null,error:'',loading:true});
 useEffect(()=>{let live=true;
  setState(old=>({path,revision,data:retainOnError&&old.path===path?old.data:null,error:'',loading:true}));
  Promise.resolve().then(()=>live?latest.current(path):undefined).then(data=>{if(live)setState({path,revision,data,error:'',loading:false})}).catch(e=>{if(live)setState(old=>remoteFailure(old,path,revision,e,retainOnError))});
  return()=>{live=false};
 },[path,revision,retainOnError]);
 return remoteSnapshot(state,path,revision,retainOnError);
}
