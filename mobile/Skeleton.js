import {tr} from './localization';
import React,{useEffect,useRef,useState,createContext,useContext} from 'react';
import {AccessibilityInfo,Animated,Easing,StyleSheet,View} from 'react-native';
const Opacity=createContext(1);
export function SkeletonGroup({children,label='Loading data',style,lang='en'}){
 const opacity=useRef(new Animated.Value(1)).current,[reduce,setReduce]=useState(true);
 useEffect(()=>{let live=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(live)setReduce(v)}).catch(()=>{});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce);return()=>{live=false;sub.remove()}},[]);
 useEffect(()=>{opacity.setValue(1);if(reduce)return;const animation=Animated.loop(Animated.sequence([Animated.timing(opacity,{toValue:.5,duration:750,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false}),Animated.timing(opacity,{toValue:1,duration:750,easing:Easing.inOut(Easing.sin),useNativeDriver:true,isInteraction:false})]));animation.start();return()=>animation.stop()},[reduce,opacity]);
 return <View style={style} accessible accessibilityRole="progressbar" accessibilityLabel={tr(lang,label)} accessibilityLiveRegion="polite"><Opacity.Provider value={opacity}>{children}</Opacity.Provider></View>;
}
export function Bone({width='100%',height=14,round=false,style}){const opacity=useContext(Opacity);return <Animated.View accessible={false} importantForAccessibility="no" style={[styles.bone,{width,height,borderRadius:round?99:5,opacity},style]}/>}
export function MetricSkeleton({styles:appStyles,lang='en'}){return <SkeletonGroup lang={lang} style={appStyles.metrics} label="Loading workspace metrics">{Array.from({length:2},(_,j)=><View style={appStyles.metric} key={j}><Bone width="78%" height={13}/><Bone width="42%" height={28} style={{marginTop:8}}/></View>)}</SkeletonGroup>}
export function RecordSkeleton({styles:appStyles,rows=4,lang='en'}){return <SkeletonGroup lang={lang} label="Loading records">{Array.from({length:rows},(_,j)=><View key={j} style={appStyles.record}><View style={appStyles.row}><Bone width={j%2?'65%':'76%'} height={19}/><Bone width={16} height={16}/></View><Bone width="35%" height={14} style={{marginTop:5}}/><Bone width="88%" height={15} style={{marginTop:14,marginBottom:16}}/><View style={appStyles.row}><Bone width={76} height={28} round/><Bone width={94} height={13}/></View></View>)}</SkeletonGroup>}
export function HistorySkeleton({lang='en'}={}){return <SkeletonGroup lang={lang} label="Loading history">{Array.from({length:3},(_,j)=><View key={j} style={styles.event}><Bone width="57%" height={16}/><Bone width="83%" height={13}/><Bone width="66%" height={13}/></View>)}</SkeletonGroup>}
export function SessionSkeleton({lang='en'}={}){return <SkeletonGroup lang={lang} label="Loading sessions" style={styles.sessions}><Bone width="92%" height={14}/><Bone width="63%" height={14}/><Bone height={44}/></SkeletonGroup>}
const styles=StyleSheet.create({bone:{backgroundColor:'#e3ebe7',maxWidth:'100%'},event:{paddingVertical:14,borderBottomWidth:1,borderColor:'#dce8e3',gap:8},sessions:{gap:9,paddingVertical:6}});
