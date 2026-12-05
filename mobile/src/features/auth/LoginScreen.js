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
export default function LoginScreen({lang,setLang,top,email,setEmail,password,setPassword,field,setField,server,setServer,error,busy,login}){const tt=value=>tr(lang,value),t=key=>labels[lang]?.[key]||labels.en[key];
 return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" backgroundColor="#12383a"/>{top}<ScrollView contentContainerStyle={styles.login}><Text style={styles.kicker}>{tt("ONE APP · FIVE TEAMS")}</Text><View style={{flexDirection:isRTL(lang)?'row-reverse':'row',flexWrap:'wrap',gap:4,marginTop:15,marginBottom:18}}>{[['en','English'],['fa','دری'],['ps','پښتو']].map(([key,label])=><ChoiceChip key={key} label={label} selected={lang===key} onPress={()=>{setLang(key);SecureStore.setItemAsync('fieldops-language',key).catch(()=>{})}}/>)}</View><Text style={styles.hero}>{t('intro')}</Text><Text style={styles.copy}>{t('choose')} {tt('Your account decides which records you can see.')}</Text><Card><Text style={styles.label}>{t('field')}</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} style={{marginBottom:16}}>{Object.entries(modules).map(([k,v])=><ChoiceChip key={k} selected={field===k} label={v.icon+'  '+tt(v.label)} onPress={()=>setField(k)}/>)}</ScrollView><Text style={styles.label}>{t('email')}</Text><TextInput accessibilityLabel={t("email")} autoCapitalize="none" keyboardType="email-address" style={styles.input} value={email} onChangeText={setEmail}/><Text style={styles.label}>{t('password')}</Text><PasswordField accessibilityLabel={t("password")} lang={lang} editable={!busy} autoComplete="current-password" style={styles.input} value={password} onChangeText={setPassword}/><Text style={styles.label}>{t('server')}</Text><TextInput accessibilityLabel={t("server")} autoCapitalize="none" keyboardType="url" style={styles.input} value={server} onChangeText={setServer}/><ErrorMessage message={localizedMessage(lang,error)}/><ActionButton onPress={login} busy={busy} label={t('signIn')+(isRTL(lang)?' ←':' →')} accessibilityLabel={t('signIn')}/></Card><Text style={styles.tip}>{tt("Use your organization's HTTPS API address. Review builds connect to the hosted service by default.")}</Text></ScrollView></SafeAreaView>;
}
