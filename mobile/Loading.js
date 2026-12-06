import {useReducedMotion} from './src/theme/motion';
import {colors,motion} from './src/theme/tokens';
import React,{useEffect,useRef} from 'react';
import {Animated,Easing,StyleSheet,View} from 'react-native';
import {Text} from './typography';
import {tr} from './localization';
export function Spinner({small=false,color=colors.primary}){
 const rotation=useRef(new Animated.Value(0)).current,reduce=useReducedMotion();
 useEffect(()=>{rotation.setValue(0);if(reduce)return;const animation=Animated.loop(Animated.timing(rotation,{toValue:1,duration:motion.spin,easing:Easing.linear,useNativeDriver:true,isInteraction:false}));animation.start();return()=>animation.stop()},[reduce,rotation]);
 return <Animated.View accessible={false} importantForAccessibility="no" style={[styles.ring,small&&styles.small,{borderColor:color==='#fff'?'rgba(255,255,255,.35)':'#d8e8e1',borderTopColor:color,borderRightColor:color,transform:[{rotate:rotation.interpolate({inputRange:[0,1],outputRange:['0deg','360deg']})}]}]}/>;
}
export function Loading({label='Loading data…',compact=false,screen=false,lang='en'}){
 return <View accessibilityRole="progressbar" accessibilityLabel={tr(lang,label)} accessibilityLiveRegion="polite" style={[styles.loading,compact&&styles.compact,screen&&styles.screen]}><Spinner/><Text style={styles.loadingText}>{tr(lang,label)}</Text></View>;
}
export function BusyLabel({busy,label,children,color='#fff',textStyle,leadingIcon,rtl=false}){
 return <View style={[styles.inline,rtl&&{flexDirection:'row-reverse'}]} accessibilityLabel={busy?label:undefined} accessibilityLiveRegion="polite">{busy?<Spinner small color={color}/>:leadingIcon}<Text style={[textStyle,styles.busyText]}>{children}</Text></View>;
}
const styles=StyleSheet.create({ring:{width:32,height:32,borderWidth:3,borderRadius:16},small:{width:18,height:18,borderRadius:9,borderWidth:2},loading:{minHeight:120,alignItems:'center',justifyContent:'center',padding:20,gap:8},loadingText:{color:colors.muted,fontSize:14,textAlign:'center',flexShrink:1},busyText:{flexShrink:1,textAlign:'center'},compact:{minHeight:58,flexDirection:'row',padding:10},screen:{flex:1},inline:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,flexWrap:'wrap'}});

// Animate a loaded group, never each individual row. Keep a visible, stable layout
// during refresh and do not rerun the animation when a form field is edited.
export function Reveal({children,loading=false,revision,style}){
 const value=useRef(new Animated.Value(1)).current;
 const reduce=useReducedMotion(),previous=useRef(null);
 React.useLayoutEffect(()=>{
  const old=previous.current;previous.current={loading,revision};
  value.stopAnimation();
  // Don't flash content backwards when the asynchronous OS preference resolves.
  if(loading||reduce||(old&&!old.loading&&Object.is(old.revision,revision))){value.setValue(1);return}
  value.setValue(0);
  const animation=Animated.timing(value,{toValue:1,duration:motion.reveal,easing:Easing.out(Easing.cubic),useNativeDriver:true,isInteraction:false});
  animation.start();
  return()=>animation.stop();
 },[loading,revision,reduce,value]);
 return <Animated.View style={[style,{opacity:value.interpolate({inputRange:[0,1],outputRange:[.55,1]}),transform:[{translateY:value.interpolate({inputRange:[0,1],outputRange:[5,0]})}]}]}>{children}</Animated.View>;
}
