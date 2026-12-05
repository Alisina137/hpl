import React from 'react';
import {View,ScrollView} from 'react-native';
import {Text} from '../../../typography';
import PasswordField from '../../../PasswordField';
import {tr,localizedMessage} from '../../../localization';
import {styles} from '../../theme/styles';
import {colors} from '../../theme/tokens';
import {ActionButton,Card,ErrorMessage} from '../../components/ui';
import {labels} from './labels';
export default function PasswordChangeScreen({lang,top,busy,error,oldPassword,setOldPassword,newPassword,setNewPassword,confirmPassword,setConfirmPassword,changePassword}){const tt=value=>tr(lang,value),t=key=>labels[lang]?.[key]||labels.en[key];
 return <View style={styles.safe}>{top}<ScrollView contentContainerStyle={styles.login} keyboardShouldPersistTaps="handled"><Text style={styles.hero}>{t('change')}</Text><Card><Text style={styles.label}>{t('current')}</Text><PasswordField lang={lang} editable={!busy} autoComplete="current-password" style={styles.input} value={oldPassword} onChangeText={setOldPassword}/><Text style={styles.label}>{t('next')}</Text><PasswordField lang={lang} editable={!busy} autoComplete="new-password" style={styles.input} value={newPassword} onChangeText={setNewPassword}/><Text style={styles.label}>{t('confirm')}</Text><PasswordField lang={lang} editable={!busy} autoComplete="new-password" style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword}/><ErrorMessage message={localizedMessage(lang,error)}/><ActionButton busy={busy} label={t('save')} onPress={changePassword}/></Card></ScrollView></View>;
}
