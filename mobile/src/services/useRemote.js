import {useEffect,useRef,useState} from 'react';
export function useRemote(path,call,revision=0){
 const latest=useRef(call);latest.current=call;
 const [state,setState]=useState({path:null,data:null,error:'',loading:true});
 useEffect(()=>{let live=true;
  setState(old=>({path,data:old.path===path?old.data:null,error:'',loading:true}));
  latest.current(path).then(data=>{if(live)setState({path,data,error:'',loading:false})}).catch(e=>{if(live)setState(old=>({path,data:old.path===path?old.data:null,error:e.message||'Request failed',loading:false}))});
  return()=>{live=false};
 },[path,revision]);
 return state.path===path?state:{path,data:null,error:'',loading:true};
}
