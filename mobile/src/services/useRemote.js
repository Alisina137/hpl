import {useEffect,useRef,useState} from 'react';
export function useRemote(path,call,revision=0,{retainOnError=true}={}){
 const latest=useRef(call);latest.current=call;
 const [state,setState]=useState({path:null,data:null,error:'',loading:true});
 useEffect(()=>{let live=true;
  setState(old=>({path,data:retainOnError&&old.path===path?old.data:null,error:'',loading:true}));
  latest.current(path).then(data=>{if(live)setState({path,data,error:'',loading:false})}).catch(e=>{if(live)setState(old=>({path,data:retainOnError&&old.path===path&&![401,403,404].includes(e.status)?old.data:null,error:e.message||'Request failed',loading:false}))});
  return()=>{live=false};
 },[path,revision,retainOnError]);
 return state.path===path?state:{path,data:null,error:'',loading:true};
}
