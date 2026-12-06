import React from 'react';
import {View,Pressable,StyleSheet,useWindowDimensions} from 'react-native';
import {Text} from '../../typography';
import {tr,isRTL} from '../../localization';
import {colors,spacing,radius,pageMaxWidth} from '../theme/tokens';
import {tabsFor} from './routes';
import NavIcon from './NavIcon';
import {bottomNavLayout as layout,responsiveBottomNav} from './layout';
export default function BottomNavigation({lang,role,tab,switchTab}){
 const routes=tabsFor(role),{width,fontScale}=useWindowDimensions(),responsive=responsiveBottomNav(width,routes.length,fontScale);
 return <View style={styles.frame}><View accessibilityRole="tablist" style={[styles.bar,isRTL(lang)&&styles.reverse]}>{routes.map(route=>{
 const selected=tab===route.key,label=tr(lang,route.label),color=selected?colors.primary:colors.subtle;
 return <Pressable accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{selected}} key={route.key} onPress={()=>switchTab(route.key)} style={({pressed})=>[styles.item,{minHeight:responsive.itemMinHeight},pressed&&{opacity:.7}]}><View style={[styles.icon,{width:responsive.indicatorWidth},selected&&styles.selected]}><NavIcon name={route.icon} color={color} size={layout.iconSize}/></View><Text style={[styles.label,{color,fontWeight:selected?'700':'500'}]}>{label}</Text></Pressable>})}</View></View>;
}
const styles=StyleSheet.create({frame:{backgroundColor:colors.surface,borderTopWidth:1,borderColor:colors.border},bar:{width:'100%',maxWidth:pageMaxWidth,alignSelf:'center',flexDirection:'row',alignItems:'stretch',gap:2,paddingHorizontal:spacing.sm,paddingTop:layout.verticalPadding,paddingBottom:layout.verticalPadding},reverse:{flexDirection:'row-reverse'},item:{flex:1,minWidth:0,minHeight:layout.itemMinHeight,alignItems:'center',justifyContent:'center',gap:layout.itemGap,paddingHorizontal:2},icon:{width:layout.indicatorWidth,height:layout.indicatorHeight,borderRadius:radius.pill,alignItems:'center',justifyContent:'center'},selected:{backgroundColor:'#e0efe6'},label:{fontSize:layout.labelSize,textAlign:'center',lineHeight:layout.labelLineHeight,flexShrink:1,maxWidth:'100%'}});
