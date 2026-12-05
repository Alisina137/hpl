import React from 'react';
import {Alert,Modal,Pressable,SafeAreaView,ScrollView,StatusBar,View} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {Loading,Spinner,BusyLabel,Reveal} from '../../../Loading';
import {MetricSkeleton,RecordSkeleton} from '../../../Skeleton';
import {tr,isRTL,formatNumber,formatKabul,localizedFieldValue,localizedMessage} from '../../../localization';
import {styles} from '../../theme/styles';
import {colors} from '../../theme/tokens';
import {modules} from '../../domain/modules';
import {ActionButton,ChoiceChip,StatusBadge,Card,ErrorMessage,MetricCard,EmptyState,LogicalRow} from '../../components/ui';
import * as SecureStore from 'expo-secure-store';
import PasswordField from '../../../PasswordField';
import {labels} from './labels';
export default function PasswordChangeScreen({lang,top,busy,error,oldPassword,setOldPassword,newPassword,setNewPassword,confirmPassword,setConfirmPassword,changePassword}){const tt=value=>tr(lang,value),t=key=>labels[lang]?.[key]||labels.en[key];
 return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" backgroundColor="#12383a"/>{top}<ScrollView contentContainerStyle={styles.login}><Text style={styles.hero}>{t('change')}</Text><Card><Text style={styles.label}>{t('current')}</Text><PasswordField lang={lang} editable={!busy} autoComplete="current-password" style={styles.input} value={oldPassword} onChangeText={setOldPassword}/><Text style={styles.label}>{t('next')}</Text><PasswordField lang={lang} editable={!busy} autoComplete="new-password" style={styles.input} value={newPassword} onChangeText={setNewPassword}/><Text style={styles.label}>{t('confirm')}</Text><PasswordField lang={lang} editable={!busy} autoComplete="new-password" style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword}/><ErrorMessage message={localizedMessage(lang,error)}/><ActionButton busy={busy} label={t('save')} onPress={changePassword}/></Card></ScrollView></SafeAreaView>;
}
