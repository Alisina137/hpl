import React from 'react';
import {View,Pressable,StyleSheet,Image} from 'react-native';
import {Text} from '../../typography';
import {BusyLabel} from '../../Loading';
import {tr,isRTL,localizedDigits} from '../../localization';
import {labels} from '../features/auth/labels';
import {styles as base} from '../theme/styles';
import {colors,spacing,radius,size} from '../theme/tokens';
import {modules} from '../domain/modules';
import {tabsFor} from './routes';
import NavIcon from './NavIcon';
import {notificationText,badgeLabel} from '../features/notifications/model';
export default function AppHeader({lang,user,tab,workspace,workspaceOpen,signingOut,logout,onProfile,onBack,onNotifications,unread=0}){
 const tt=value=>tr(lang,value),t=key=>labels[lang]?.[key]||labels.en[key],rtl=isRTL(lang);
 const authenticated=user&&!user.must_change_password,route=tabsFor(user?.role).find(item=>item.key===tab);
 const sub=authenticated?(user.role==='admin'&&!(tab==='workspaces'&&workspaceOpen)?tt('Organization administrator'):tt(modules[workspace]?.label||'Workspace')+' · '+tt(user.role)):tt('ONE APP · FIVE TEAMS');
 const title=authenticated?(tab==='workspaces'&&workspaceOpen?tt(modules[workspace]?.label):tt(route?.label||'Home')):'HPL';
 const initials=String(user?.name||'').trim().split(/\s+/u).filter(Boolean).slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase();
 return <View style={[base.header,styles.header,rtl&&{flexDirection:'row-reverse'}]}>
 {authenticated&&tab==='workspaces'&&workspaceOpen?<Pressable accessibilityRole="button" accessibilityLabel={tt('Back to workspaces')} onPress={onBack} style={styles.mark}><NavIcon name={rtl?'back-right':'back-left'} color={colors.onPrimary}/></Pressable>:<View style={styles.brandMark} accessible={false}><Image source={require('../../assets/hpl-icon.png')} accessible={false} resizeMode="contain" style={styles.brandImage}/></View>}
 <View style={{flex:1,minWidth:0}}><Text accessibilityRole="header" numberOfLines={2} style={styles.title}>{title}</Text><Text numberOfLines={2} style={styles.subtitle}>{sub}</Text></View>
 {authenticated&&onNotifications&&<Pressable accessibilityRole="button" accessibilityLabel={notificationText(lang,'Notifications',tr)+(unread>0?' '+localizedDigits(lang,badgeLabel(unread)):'')} onPress={onNotifications} style={styles.bell}><View style={styles.bellShape}><View style={styles.bellBody}/><View style={styles.bellRim}/><View style={styles.bellClapper}/></View>{unread>0&&<View style={[styles.badge,rtl&&styles.badgeRtl]}><Text style={styles.badgeText}>{localizedDigits(lang,badgeLabel(unread))}</Text></View>}</Pressable>}
 {authenticated?<Pressable accessibilityRole="button" accessibilityLabel={tt('Profile')} onPress={onProfile} style={styles.avatar}><Text style={styles.avatarText}>{initials||'•'}</Text></Pressable>:user?<Pressable accessibilityRole="button" accessibilityLabel={t('signOut')} accessibilityState={{disabled:signingOut,busy:signingOut}} style={base.touch} onPress={logout} disabled={signingOut}><BusyLabel busy={signingOut} label={t('signOut')} textStyle={base.signout}>{t('signOut')}</BusyLabel></Pressable>:null}</View>;
}
const styles=StyleSheet.create({header:{gap:spacing.sm,minHeight:76},bell:{width:44,height:44,alignItems:'center',justifyContent:'center'},bellShape:{width:23,height:23,alignItems:'center',justifyContent:'center'},bellBody:{width:15,height:14,borderTopLeftRadius:8,borderTopRightRadius:8,borderWidth:2,borderColor:colors.onPrimary,borderBottomWidth:0},bellRim:{height:2,width:21,borderRadius:2,backgroundColor:colors.onPrimary},bellClapper:{height:3,width:5,borderRadius:2,backgroundColor:colors.onPrimary,marginTop:2},badge:{position:'absolute',top:0,right:0,minWidth:17,minHeight:17,borderRadius:9,paddingHorizontal:3,alignItems:'center',justifyContent:'center',backgroundColor:'#b83e33'},badgeRtl:{right:undefined,left:0},badgeText:{color:'#ffffff',fontSize:11,fontWeight:'800'},mark:{height:size.touch,width:size.touch,borderRadius:radius.input,backgroundColor:'#285a54',alignItems:'center',justifyContent:'center'},brandMark:{height:size.touch,width:size.touch,borderRadius:radius.input,backgroundColor:'#06274E',alignItems:'center',justifyContent:'center',overflow:'hidden'},brandImage:{width:64,height:64},title:{color:colors.onPrimary,fontSize:20,fontWeight:'700'},subtitle:{fontSize:12,color:colors.onHeaderMuted,marginTop:3},avatar:{width:size.touch,height:size.touch,borderRadius:99,backgroundColor:'#285a54',borderWidth:1,borderColor:'#5b897b',alignItems:'center',justifyContent:'center'},avatarText:{fontSize:15,fontWeight:'700',color:colors.onHeader,textAlign:'center'}});
