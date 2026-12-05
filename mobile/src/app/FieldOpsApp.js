import React,{useEffect,useState,useRef} from 'react';
import {Alert,SafeAreaView,StatusBar,View,Pressable} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {http,isConnectionError} from '../../http';
import {tr,language,localizedMessage} from '../../localization';
import {Text} from '../../typography';
import {Loading} from '../../Loading';
import {styles} from '../theme/styles';
import {colors} from '../theme/tokens';
import {modules} from '../domain/modules';
import {isDirty} from '../domain/presentation';
import {labels} from '../features/auth/labels';
import LoginScreen from '../features/auth/LoginScreen';
import PasswordChangeScreen from '../features/auth/PasswordChangeScreen';
import RecoveryScreen from '../features/auth/RecoveryScreen';
import RecordsScreen from '../features/records/RecordsScreen';
import RecordDetailScreen from '../features/records/RecordDetailScreen';
import ProfileSettings from '../../ProfileSettings';
import AppHeader from '../navigation/AppHeader';
import BottomNavigation from '../navigation/BottomNavigation';
const DEMO=process.env.EXPO_PUBLIC_API_URL||'http://10.0.2.2:4000';
export default function FieldOpsApp({lang,setLang}){
 const[server,setServer]=useState(DEMO),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[field,setField]=useState(''),[token,setToken]=useState(''),[user,setUser]=useState(null),[workspace,setWorkspace]=useState(''),[records,setRecords]=useState([]),[summary,setSummary]=useState(null),[search,setSearch]=useState(''),[selected,setSelected]=useState(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[oldPassword,setOldPassword]=useState(''),[newPassword,setNewPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[tab,setTab]=useState('mine'),[filter,setFilter]=useState(''),[page,setPage]=useState(1),[total,setTotal]=useState(0),[loading,setLoading]=useState(true),[reason,setReason]=useState(''),[fieldNote,setFieldNote]=useState(''),[detailTab,setDetailTab]=useState('overview'),[restoring,setRestoring]=useState(true),[opening,setOpening]=useState(null),[signingOut,setSigningOut]=useState(false),[restoreError,setRestoreError]=useState(''),[connectionError,setConnectionError]=useState(''),[lastLoaded,setLastLoaded]=useState(null),[searchTerm,setSearchTerm]=useState(''),[stale,setStale]=useState(false);
 const detailId=useRef(0);
 const loadId=useRef(0),activeToken=useRef(token);activeToken.current=token;
 useEffect(()=>{const timer=setTimeout(()=>{setSearchTerm(search);setPage(1)},300);return()=>clearTimeout(timer)},[search]);
 const clearSession=async(message='')=>{activeToken.current='';loadId.current++;detailId.current++;setToken('');setUser(null);setPassword('');setOldPassword('');setNewPassword('');setConfirmPassword('');setFieldNote('');setReason('');setSelected(null);setRecords([]);setSummary(null);setSearch('');setSearchTerm('');setFilter('');setPage(1);setTotal(0);setOpening(null);setLoading(false);setConnectionError('');setRestoreError('');setStale(false);setLastLoaded(null);setError(message);try{await SecureStore.deleteItemAsync('fieldops-auth')}catch{}};
 const call=async(path,method='GET',body,credential=token)=>{try{
  const {data}=await http(server.replace(/\/$/,'')+'/api'+path,{method,headers:{'Content-Type':'application/json',...(credential?{Authorization:'Bearer '+credential}:{})},...(body?{body:JSON.stringify(body)}:{})});
  if(credential===activeToken.current)setConnectionError('');else if(credential===token&&token)throw Error('Session expired');return data;
 }catch(e){if(credential===activeToken.current){if(e.status===401&&credential)await clearSession('Session expired');else if(isConnectionError(e)){setConnectionError(e.message);setStale(true)}}throw e}};
 const restore=async()=>{setRestoring(true);setRestoreError('');try{
  const storedLanguage=await SecureStore.getItemAsync('fieldops-language');if(storedLanguage)setLang(language(storedLanguage));
  const saved=await SecureStore.getItemAsync('fieldops-auth');if(!saved)return;
  let session;try{session=JSON.parse(saved)}catch{await clearSession();return}
  if(typeof session.server!=='string'||!/^https?:\/\//i.test(session.server)||typeof session.token!=='string'||!/^[a-f0-9]{64}$/.test(session.token)){await clearSession();return}
  setServer(session.server);const {data}=await http(session.server.replace(/\/$/,'')+'/api/me',{headers:{Authorization:'Bearer '+session.token}});
  activeToken.current=session.token;setToken(session.token);setUser(data.user);setTab(data.user.role==='employee'?'mine':'records');setLang(language(data.user.locale));setWorkspace(data.modules[0]);setConnectionError('');setStale(false);
 }catch(e){if(e.status===401)await clearSession('Session expired');else setRestoreError(e.message||'Connection unavailable')}finally{setRestoring(false)}};
 useEffect(()=>{restore()},[]);
 const refresh=async(key=workspace,term=searchTerm,currentPage=page)=>{if(!key||tab==='profile')return;const id=++loadId.current;setLoading(true);try{const [r,s]=await Promise.all([call(`/${key}/records?q=${encodeURIComponent(term)}&status=${encodeURIComponent(filter)}&assignment=${tab==='mine'?'mine':'all'}&page=${currentPage}`),call(`/${key}/summary`)]);if(id!==loadId.current)return;setRecords(r.records);setSummary(s);setTotal(r.total);setError('');setStale(false);setLastLoaded(Date.now())}catch(e){if(id===loadId.current){setError(e.message);setStale(true)}}finally{if(id===loadId.current)setLoading(false)}};
 useEffect(()=>{if(token&&workspace&&!user?.must_change_password)refresh();return()=>{loadId.current++}},[token,workspace,user?.must_change_password,tab,filter,page,searchTerm]);
 const switchTab=next=>{if(next===tab)return;detailId.current++;setOpening(null);setLoading(next!=='profile');setTab(next);setPage(1);setFilter('');setSearch('');setSearchTerm('');setStale(false);setLastLoaded(null);setSelected(null);setRecords([])};
 const openRecord=async row=>{const id=++detailId.current;setOpening(row.id);try{const latest=await call(`/${workspace}/records/${row.id}`);if(id!==detailId.current)return;setSelected(latest);setStatus(latest.status);setReason('');setFieldNote(latest.payload?.field_note||'');setDetailTab('overview')}catch(e){if(id===detailId.current)Alert.alert(tt("Could not open record"),localizedMessage(lang,e.message))}finally{if(id===detailId.current)setOpening(null)}};
 const login=async()=>{setBusy(true);setError('');try{const result=await call('/login','POST',{email,password,field},'');const localeResult=await call('/me/locale','PATCH',{locale:lang},result.token);activeToken.current=result.token;setToken(result.token);setUser(localeResult.user);setConnectionError('');setStale(false);setTab(result.user.role==='employee'?'mine':'records');const key=result.user.role==='admin'?(field||'operations'):result.user.module;setWorkspace(key);await SecureStore.setItemAsync('fieldops-auth',JSON.stringify({server:server.replace(/\/$/,''),token:result.token}));setPassword('')}catch(e){setError(e.message)}finally{setBusy(false)}};
 const logout=async()=>{if(signingOut)return;setSigningOut(true);try{await call('/logout','POST')}catch{}finally{await clearSession();setSigningOut(false)}};
 const update=async()=>{if(stale||connectionError){Alert.alert(tt('Connection unavailable'),tt('Reconnect and reload this record before editing.'));return}setBusy(true);try{await call(`/${workspace}/records/${selected.id}`,'PATCH',{status,version:selected.version,field_note:fieldNote,...(selected.reason_statuses?.includes(status)?{reason}:{})});await openRecord(selected);await refresh()}catch(e){if(e.code==='VERSION_CONFLICT'){Alert.alert(tt("Record changed"),localizedMessage(lang,e.message),[{text:tt('Keep reviewing'),style:'cancel'},{text:tt('Reload latest'),onPress:()=>{if(e.latest?.archived_at){setSelected(null);refresh()}else{openRecord(e.latest)}}}])}else if(e.status===403||e.status===404){Alert.alert(tt("Access changed"),localizedMessage(lang,e.message));setSelected(null);refresh()}else Alert.alert(tt("Could not update"),localizedMessage(lang,e.message))}finally{setBusy(false)}};
 const t=key=>labels[lang]?.[key]||labels.en[key],tt=value=>tr(lang,value);
 const closeRecord=()=>{if(!selected||busy)return;if(isDirty(selected,status,fieldNote,reason))Alert.alert(tt('Discard changes?'),tt('Your unsaved changes will be lost.'),[{text:tt('Keep editing'),style:'cancel'},{text:tt('Discard'),onPress:()=>setSelected(null)}]);else setSelected(null)};

 const switchWorkspace=k=>{if(k===workspace||user?.role!=='admin')return;detailId.current++;loadId.current++;setOpening(null);setLoading(true);setWorkspace(k);setSelected(null);setPage(1);setSearch('');setSearchTerm('');setFilter('');setRecords([]);setSummary(null);setLastLoaded(null);setStale(false)};
 const changePassword=async()=>{if(newPassword!==confirmPassword){setError('Passwords do not match');return}setBusy(true);try{const result=await call('/change-password','POST',{currentPassword:oldPassword,newPassword});setUser(result.user);setOldPassword('');setNewPassword('');setConfirmPassword('');setError('')}catch(e){setError(e.message)}finally{setBusy(false)}};
 const top=<AppHeader lang={lang} user={user} signingOut={signingOut} logout={logout}/>;
 if(restoring)return <SafeAreaView style={styles.safe}><Loading lang={lang} screen label="Restoring your session…"/></SafeAreaView>;
 if(restoreError)return <RecoveryScreen lang={lang} top={top} restoreError={restoreError} restore={restore} clearSession={clearSession}/>;
 if(user?.must_change_password)return <PasswordChangeScreen {...{lang,top,busy,error,oldPassword,setOldPassword,newPassword,setNewPassword,confirmPassword,setConfirmPassword,changePassword}}/>;
 if(!user)return <LoginScreen {...{lang,setLang,top,email,setEmail,password,setPassword,field,setField,server,setServer,error,busy,login}}/>;
 return <SafeAreaView style={styles.safe}><StatusBar barStyle="light-content" backgroundColor={colors.header}/>{top}
 {connectionError&&<View style={styles.connection}><Text accessibilityLiveRegion="polite" style={styles.error}>{localizedMessage(lang,connectionError)} {tt('Changes are not queued offline.')}</Text><Pressable style={styles.touch} onPress={()=>tab==='profile'?call('/me').catch(()=>{}):refresh()}><Text style={styles.refresh}>{tt('Retry connection')}</Text></Pressable></View>}
 {tab==='profile'?<ProfileSettings user={user} lang={lang} workspaceLabel={user.role==='admin'?'All workspaces':modules[user.module]?.label} call={call} onUser={value=>{setUser(value);setLang(language(value.locale));SecureStore.setItemAsync('fieldops-language',language(value.locale)).catch(()=>{})}} logout={logout}/>:<RecordsScreen {...{lang,user,workspace,switchWorkspace,loading,summary,search,setSearch,searchTerm,setSearchTerm,page,setPage,refresh,filter,setFilter,tab,error,stale,lastLoaded,records,opening,connectionError,openRecord,total}}/>}
 <BottomNavigation lang={lang} tab={tab} switchTab={switchTab}/>
 {selected&&<RecordDetailScreen {...{lang,user,selected,closeRecord,busy,detailTab,setDetailTab,call,status,setStatus,reason,setReason,fieldNote,setFieldNote,stale,connectionError,refresh,openRecord,update}}/>}
 </SafeAreaView>;
}
