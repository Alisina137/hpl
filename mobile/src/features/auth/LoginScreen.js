import React,{useState} from 'react';
import {ScrollView,View,Pressable,StyleSheet,KeyboardAvoidingView,Platform} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {Text,TextInput} from '../../../typography';
import PasswordField from '../../../PasswordField';
import {tr,isRTL,localizedMessage} from '../../../localization';
import {styles as base} from '../../theme/styles';
import {colors,spacing,radius,size,pageMaxWidth} from '../../theme/tokens';
import {modules} from '../../domain/modules';
import {ActionButton,ChoiceChip,Card,ErrorMessage} from '../../components/ui';
import {labels} from './labels';
import NavIcon from '../../navigation/NavIcon';
const icons={operations:'work',logistics:'records',recruitment:'team',inventory:'workspaces',support:'activity'};
export default function LoginScreen({lang,setLang,top,email,setEmail,password,setPassword,field,setField,server,setServer,error,busy,login}){
 const [advanced,setAdvanced]=useState(false),tt=value=>tr(lang,value),t=key=>labels[lang]?.[key]||labels.en[key],rtl=isRTL(lang);
 return <View style={base.safe}>{top}<KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
 <View style={[styles.languages,rtl&&styles.reverse]}>{[['en','English'],['fa','دری'],['ps','پښتو']].map(([key,label])=><ChoiceChip key={key} label={label} selected={lang===key} disabled={busy} onPress={()=>{setLang(key);SecureStore.setItemAsync('fieldops-language',key).catch(()=>{})}}/>)}</View>
 <Text style={styles.kicker}>{tt('SECURE WORKSPACE')}</Text><Text accessibilityRole="header" style={styles.title}>{tt('Welcome back')}</Text><Text style={styles.copy}>{tt('Sign in with the account provided by your administrator.')}</Text>
 <Card style={styles.card}><Text style={styles.label}>{tt('Work area')}</Text><Text style={styles.hint}>{tt('Your account determines your access. Choose a department or use your assigned workspace.')}</Text>
 <View style={[styles.grid,rtl&&styles.reverse]}>{[['',{label:'Use assigned workspace'}],...Object.entries(modules)].map(([key,item])=>{
 const active=field===key;
 return <Pressable accessibilityRole="button" accessibilityLabel={tt(item.label)} accessibilityState={{selected:active,disabled:busy}} disabled={busy} key={key||'assigned'} onPress={()=>setField(key)} style={({pressed})=>[styles.option,active&&styles.optionActive,pressed&&{opacity:.75}]}><View style={styles.optionIcon}><NavIcon name={icons[key]||'workspaces'} color={colors.primary}/></View><Text style={[styles.optionText,active&&{color:colors.primary}]}>{tt(item.label)}</Text></Pressable>})}</View>
 <Text style={styles.label}>{t('email')}</Text><TextInput accessibilityLabel={t('email')} autoComplete="email" editable={!busy} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" style={base.input} value={email} onChangeText={setEmail} placeholder="name@example.com" placeholderTextColor={colors.subtle}/>
 <Text style={styles.label}>{t('password')}</Text><PasswordField accessibilityLabel={t('password')} lang={lang} editable={!busy} autoComplete="current-password" style={base.input} value={password} onChangeText={setPassword}/>
 <ErrorMessage message={localizedMessage(lang,error)}/><ActionButton onPress={login} busy={busy} disabled={!email.trim()||!password} label={t('signIn')}/></Card>
 <Pressable accessibilityRole="button" accessibilityLabel={tt('Connection settings')} accessibilityState={{expanded:advanced}} onPress={()=>setAdvanced(v=>!v)} style={[styles.advanced,rtl&&styles.reverse]}><Text style={styles.advancedLabel}>{tt('Connection settings')}</Text><Text style={styles.hint}>{advanced?'−':'+'}</Text></Pressable>
 {advanced&&<Card><Text style={styles.label}>{tt('API address')}</Text>{__DEV__?<TextInput accessibilityLabel={tt('API address')} editable={!busy} autoCapitalize="none" autoCorrect={false} keyboardType="url" style={base.input} value={server} onChangeText={setServer}/>:<Text ltr style={styles.endpoint}>{server}</Text>}<Text style={styles.hint}>{tt(__DEV__?'Use a trusted local or HTTPS server for development.':'This build uses its configured secure server.')}</Text></Card>}
 <Text style={styles.footer}>{tt('Contact your administrator for account access.')}</Text></ScrollView></KeyboardAvoidingView></View>;
}
const styles=StyleSheet.create({content:{width:'100%',maxWidth:pageMaxWidth,alignSelf:'center',paddingHorizontal:spacing.screen,paddingTop:spacing.screenTop,paddingBottom:spacing.screenBottom,gap:spacing.lg},languages:{flexDirection:'row',flexWrap:'wrap',gap:4},reverse:{flexDirection:'row-reverse'},kicker:{color:colors.primary,fontSize:12,fontWeight:'700',letterSpacing:1},title:{fontSize:32,fontWeight:'800',color:colors.text},copy:{fontSize:15,lineHeight:23,color:colors.muted},card:{gap:spacing.xs},label:{fontSize:13,fontWeight:'700',color:colors.text,marginBottom:spacing.xs},hint:{fontSize:13,color:colors.muted,lineHeight:20},grid:{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm,marginTop:spacing.sm,marginBottom:spacing.lg},option:{flexBasis:'46%',flexGrow:1,minHeight:72,backgroundColor:colors.surfaceSoft,borderColor:colors.border,borderWidth:1,borderRadius:radius.input,padding:spacing.sm,gap:spacing.xs},optionActive:{backgroundColor:'#edf6f0',borderColor:colors.primary,borderWidth:2,padding:spacing.sm-1},optionIcon:{width:32,height:30,alignItems:'center',justifyContent:'center',borderRadius:radius.sm,backgroundColor:colors.surface},optionText:{fontSize:13,fontWeight:'600',color:colors.text},advanced:{flexDirection:'row',alignItems:'center',minHeight:size.touch,gap:spacing.sm},advancedLabel:{flex:1,fontSize:14,color:colors.muted,fontWeight:'600'},endpoint:{fontSize:13,color:colors.text,marginVertical:spacing.sm},footer:{textAlign:'center',fontSize:12,color:colors.muted,lineHeight:18}});
