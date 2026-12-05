import React from 'react';
import {View,Pressable} from 'react-native';
import {Text} from '../../typography';
import {tr,isRTL} from '../../localization';
import {styles} from '../theme/styles';
export default function BottomNavigation({lang,tab,switchTab}){const tt=value=>tr(lang,value);
 return <View style={[styles.bottomNav,isRTL(lang)&&{flexDirection:'row-reverse'}]}>{[['mine','My work'],['records','Records'],['profile','Profile']].map(([key,label])=><Pressable accessibilityRole="tab" accessibilityLabel={tt(label)} accessibilityState={{selected:tab===key}} key={key} onPress={()=>switchTab(key)} style={[styles.navItem,tab===key&&styles.navActive]}><Text style={[styles.chipText,tab===key&&{color:'#fff'}]}>{tt(label)}</Text></Pressable>)}</View>;
}
