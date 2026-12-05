import React from 'react';
import {View,Pressable,StyleSheet} from 'react-native';
import {Text} from '../../typography';
import {BusyLabel} from '../../Loading';
import {tr,isRTL} from '../../localization';
import {labels} from '../features/auth/labels';
import {styles as base} from '../theme/styles';
import {colors,spacing,radius,size} from '../theme/tokens';
import {modules} from '../domain/modules';
import {tabsFor} from './routes';
import NavIcon from './NavIcon';
export default function AppHeader({lang,user,tab,workspace,workspaceOpen,signingOut,logout,onProfile,onBack}){
 const tt=value=>tr(lang,value),t=key=>labels[lang]?.[key]||labels.en[key],rtl=isRTL(lang);
 const authenticated=user&&!user.must_change_password,route=tabsFor(user?.role).find(item=>item.key===tab);
 const sub=authenticated?(user.role==='admin'&&!(tab==='workspaces'&&workspaceOpen)?tt('Organization administrator'):tt(modules[workspace]?.label||'Workspace')+' · '+tt(user.role)):tt('ONE APP · FIVE TEAMS');
 const title=authenticated?(tab==='workspaces'&&workspaceOpen?tt(modules[workspace]?.label):tt(route?.label||'Home')):'FIELDOPS SUITE';
 const initials=String(user?.name||'').trim().split(/\s+/u).filter(Boolean).slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase();
 return <View style={[base.header,styles.header,rtl&&{flexDirection:'row-reverse'}]}>
 {authenticated&&tab==='workspaces'&&workspaceOpen?<Pressable accessibilityRole="button" accessibilityLabel={tt('Back to workspaces')} onPress={onBack} style={styles.mark}><NavIcon name={rtl?'back-right':'back-left'} color={colors.onPrimary}/></Pressable>:<View style={styles.mark} accessible={false}><View style={styles.bars}>{[9,15,23].map((h,i)=><View key={i} style={{width:5,height:h,backgroundColor:colors.accent,borderRadius:1.5}}/>)}</View></View>}
 <View style={{flex:1,minWidth:0}}><Text accessibilityRole="header" style={styles.title}>{title}</Text><Text style={styles.subtitle}>{sub}</Text></View>
 {authenticated?<Pressable accessibilityRole="button" accessibilityLabel={tt('Profile')} onPress={onProfile} style={styles.avatar}><Text style={styles.avatarText}>{initials||'•'}</Text></Pressable>:user?<Pressable accessibilityRole="button" accessibilityLabel={t('signOut')} accessibilityState={{disabled:signingOut,busy:signingOut}} style={base.touch} onPress={logout} disabled={signingOut}><BusyLabel busy={signingOut} label={t('signOut')} textStyle={base.signout}>{t('signOut')}</BusyLabel></Pressable>:null}</View>;
}
const styles=StyleSheet.create({header:{gap:spacing.md,minHeight:76},mark:{height:size.touch,width:size.touch,borderRadius:radius.input,backgroundColor:'#285a54',alignItems:'center',justifyContent:'center'},bars:{flexDirection:'row',alignItems:'flex-end',gap:3},title:{color:colors.onPrimary,fontSize:20,fontWeight:'700'},subtitle:{fontSize:12,color:colors.onHeaderMuted,marginTop:3},avatar:{width:size.touch,height:size.touch,borderRadius:99,backgroundColor:'#285a54',borderWidth:1,borderColor:'#5b897b',alignItems:'center',justifyContent:'center'},avatarText:{fontSize:15,fontWeight:'700',color:colors.onHeader,textAlign:'center'}});
