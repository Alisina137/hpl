import React from 'react';
import {View,Pressable} from 'react-native';
import {Text} from '../../typography';
import {BusyLabel} from '../../Loading';
import {tr,isRTL} from '../../localization';
import {labels} from '../features/auth/labels';
import {styles} from '../theme/styles';
import {colors} from '../theme/tokens';
export default function AppHeader({lang,user,signingOut,logout}){const tt=value=>tr(lang,value),t=key=>labels[lang]?.[key]||labels.en[key];
 return <View style={[styles.header,isRTL(lang)&&{flexDirection:'row-reverse'}]}><View style={{flex:1,minWidth:0}}><Text style={styles.logo}>F  FIELDOPS <Text style={{color:colors.accent}}>SUITE</Text></Text><Text style={styles.subhead}>{user?`${user.name} · ${tt(user.role)}`:tt('EMPLOYEE COMPANION')}</Text></View>{user&&<Pressable accessibilityRole="button" accessibilityLabel={t("signOut")} accessibilityState={{disabled:signingOut,busy:signingOut}} style={styles.touch} onPress={logout} disabled={signingOut}><BusyLabel busy={signingOut} label={t('signOut')} textStyle={styles.signout}>{t('signOut')}</BusyLabel></Pressable>}</View>;
}
