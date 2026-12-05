import React,{useEffect,useState} from 'react';
import {Keyboard,Platform,SafeAreaView,StatusBar,StyleSheet,View} from 'react-native';
import {colors} from '../theme/tokens';
import {androidBarPadding} from '../theme/system-bars';
export function useAndroidBarPadding(){
 const [keyboardVisible,setKeyboardVisible]=useState(()=>Keyboard.isVisible?.()||false);
 useEffect(()=>{
  if(Platform.OS!=='android')return;
  const show=Keyboard.addListener('keyboardDidShow',()=>setKeyboardVisible(true));
  const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboardVisible(false));
  return()=>{show.remove();hide.remove()};
 },[]);
 return Platform.OS==='android'?androidBarPadding(StatusBar.currentHeight,keyboardVisible):{top:0,bottom:0};
}
// Applied exactly once at the root. Only the colored backing extends under system bars.
export default function ScreenFrame({children}){
 const {top,bottom}=useAndroidBarPadding();
 return <View style={styles.root}><StatusBar barStyle="light-content"/>
 {Platform.OS==='android'?<>
  <View accessible={false} importantForAccessibility="no" style={{height:top,backgroundColor:colors.header}}/>
  <View style={styles.body}>{children}</View>
  <View accessible={false} importantForAccessibility="no" style={{height:bottom,backgroundColor:colors.surface}}/>
 </>:<SafeAreaView style={styles.nativeSafe}><View style={styles.body}>{children}</View></SafeAreaView>}
 </View>;
}
const styles=StyleSheet.create({root:{flex:1,backgroundColor:colors.header},nativeSafe:{flex:1,backgroundColor:colors.header},body:{flex:1,minHeight:0,backgroundColor:colors.canvas}});
