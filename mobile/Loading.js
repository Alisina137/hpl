import React,{useEffect,useRef,useState} from 'react';
import {AccessibilityInfo,Animated,Easing,StyleSheet,View,Text} from 'react-native';
export function Spinner({small=false,color='#175e51'}){
 const rotation=useRef(new Animated.Value(0)).current,[reduce,setReduce]=useState(true);
 useEffect(()=>{let active=true;AccessibilityInfo.isReduceMotionEnabled().then(v=>{if(active)setReduce(v)}).catch(()=>{});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',setReduce);return()=>{active=false;sub.remove()}},[]);
 useEffect(()=>{rotation.setValue(0);if(reduce)return;const animation=Animated.loop(Animated.timing(rotation,{toValue:1,duration:780,easing:Easing.linear,useNativeDriver:true,isInteraction:false}));animation.start();return()=>animation.stop()},[reduce,rotation]);
 return <Animated.View accessible={false} importantForAccessibility="no" style={[styles.ring,small&&styles.small,{borderColor:color==='#fff'?'rgba(255,255,255,.35)':'#d8e8e1',borderTopColor:color,borderRightColor:color,transform:[{rotate:rotation.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}]}/>;
}
export function Loading({label='Loading data…',compact=false,screen=false}){
 return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityLiveRegion="polite" style={[styles.loading,compact&&styles.compact,screen&&styles.screen]}><View style={styles.tile}><Spinner/></View><Text style={styles.label}>{label}</Text></View>;
}
export function BusyLabel({busy,label,children,color='#fff',textStyle}){
 return <View style={styles.inline} accessibilityLiveRegion="polite">{busy&&<Spinner small color={color}/>}<Text style={textStyle}>{busy?label:children}</Text></View>;
}
const styles=StyleSheet.create({ring:{width:32,height:32,borderWidth:3,borderRadius:16},small:{width:18,height:18,borderRadius:9,borderWidth:2},loading:{minHeight:146,alignItems:'center',justifyContent:'center',gap:12,padding:20},compact:{minHeight:58,flexDirection:'row',padding:10},screen:{flex:1},tile:{width:56,height:56,borderRadius:17,backgroundColor:'#f0f7f3',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#e1ece6'},label:{fontSize:14,fontWeight:'600',color:'#476b62',textAlign:'center'},inline:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,flexWrap:'wrap'}});
