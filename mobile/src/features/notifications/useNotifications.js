import {useCallback,useEffect,useRef,useState} from 'react';
import {AppState} from 'react-native';
import {consumeNotificationOpen,subscribeNotifications} from './native';
const empty={items:[],unread:0,pushAvailable:false,pushRegistered:false};
export function useNotifications(user,token,call,revision,onOpen){
 const scope=user&&!user.must_change_password&&token?String(user.id)+'|'+token+'|'+user.role+'|'+user.module:null,ref=useRef(call),open=useRef(onOpen),sequence=useRef(0),pending=useRef(false),queued=useRef(false);ref.current=call;open.current=onOpen;
 const [state,setState]=useState({scope:null,data:empty,error:'',loading:false});
 const refresh=useCallback(async()=>{if(!scope)return;if(pending.current){queued.current=true;return;}const id=++sequence.current;pending.current=true;setState(old=>({scope,data:old.scope===scope?old.data:empty,error:'',loading:true}));try{const data=await ref.current('/me/notifications');if(id===sequence.current)setState({scope,data,error:'',loading:false})}catch(e){if(id===sequence.current)setState({scope,data:empty,error:e.message||'Notifications unavailable',loading:false})}finally{if(id===sequence.current){pending.current=false;if(queued.current){queued.current=false;refresh()}}}},[scope]);
 useEffect(()=>{pending.current=false;queued.current=false;sequence.current++;setState({scope,data:empty,error:'',loading:!!scope});if(!scope)return;refresh();const timer=setInterval(()=>{if(AppState.currentState==='active')refresh()},60000),sub=AppState.addEventListener('change',s=>{if(s==='active')refresh()}),unsub=subscribeNotifications(()=>refresh(),()=>{open.current?.();refresh()});let alive=true;consumeNotificationOpen().then(flag=>{if(alive&&flag)open.current?.()}).catch(()=>{});return()=>{alive=false;clearInterval(timer);sub.remove();unsub();sequence.current++;pending.current=false;queued.current=false}},[scope,refresh]);
 useEffect(()=>{if(scope)refresh()},[revision,refresh]);
 const mark=async keys=>{if(!scope)return;const id=++sequence.current;pending.current=true;setState(old=>({...old,loading:true}));try{const data=await ref.current('/me/notifications/read','POST',{keys});if(id===sequence.current)setState({scope,data,error:'',loading:false})}catch(e){if(id===sequence.current)setState({scope,data:empty,error:e.message||'Notifications unavailable',loading:false});throw e}finally{if(id===sequence.current){pending.current=false;if(queued.current){queued.current=false;refresh()}}}};
 return {...(state.scope===scope?state:{data:empty,error:'',loading:!!scope}),refresh,mark};
}
