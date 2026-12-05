import React,{createContext,useContext,useEffect,useState} from 'react';
import {AccessibilityInfo} from 'react-native';
// Conservative default: do not animate until the OS preference is known.
const Context=createContext(true);
export function MotionProvider({children}){
 const [reduce,setReduce]=useState(true);
 useEffect(()=>{let active=true,changed=false;const subscription=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{changed=true;if(active)setReduce(value)});
 AccessibilityInfo.isReduceMotionEnabled().then(value=>{if(active&&!changed)setReduce(value)}).catch(()=>{});
 return()=>{active=false;subscription.remove()}},[]);
 return <Context.Provider value={reduce}>{children}</Context.Provider>
}
export function useReducedMotion(){return useContext(Context)}
