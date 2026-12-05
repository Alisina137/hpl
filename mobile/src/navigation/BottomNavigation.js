import React from 'react';
import {View,Pressable,StyleSheet} from 'react-native';
import {Text} from '../../typography';
import {tr,isRTL} from '../../localization';
import {colors,spacing,radius} from '../theme/tokens';
import {tabsFor} from './routes';
import NavIcon from './NavIcon';
export default function BottomNavigation({lang,role,tab,switchTab}){
 return <View style={[styles.bar,isRTL(lang)&&styles.reverse]}>{tabsFor(role).map(route=>{
 const selected=tab===route.key,label=tr(lang,route.label),color=selected?colors.primary:colors.muted;
 return <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected}} key={route.key} onPress={()=>switchTab(route.key)} style={({pressed})=>[styles.item,pressed&&{opacity:.7}]}><View style={[styles.icon,selected&&styles.selected]}><NavIcon name={route.icon} color={color}/></View><Text style={[styles.label,{color,fontWeight:selected?'700':'500'}]}>{label}</Text></Pressable>})}</View>;
}
const styles=StyleSheet.create({bar:{flexDirection:'row',alignItems:'stretch',gap:2,paddingHorizontal:spacing.sm,paddingTop:spacing.sm,paddingBottom:spacing.sm,backgroundColor:colors.surface,borderTopWidth:1,borderColor:colors.border},reverse:{flexDirection:'row-reverse'},item:{flex:1,minWidth:0,minHeight:58,alignItems:'center',justifyContent:'center',gap:3,paddingHorizontal:2},icon:{width:44,height:32,borderRadius:radius.input,alignItems:'center',justifyContent:'center'},selected:{backgroundColor:'#e5f1e9'},label:{fontSize:12,textAlign:'center',lineHeight:16}});
