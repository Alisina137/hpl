import {startTab,canNavigate,isRecordRoute,backDestination} from '../navigation/routes';
import {defaultServer,normalizeEndpoint} from '../features/auth/connection';
import RoleHome,{WorkspaceDirectory} from '../features/dashboard/RoleHome';
import TeamDirectory from '../features/team/TeamDirectory';
import {prepareAttachmentCache} from '../features/attachments/files';
import {prepareTransferCache} from '../features/transfers/files';
import {prepareHandoverCache} from '../features/team/handover-pdf';
import ActivityScreen from '../features/activity/ActivityScreen';
import React,{useEffect,useState,useRef} from 'react';
import {Alert,AppState,BackHandler,View,Pressable} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {isConnectionError} from '../../http';
import {requestApi,requestCsv,mobileRecordListPath} from '../services/api';
import {parseStoredSession,sessionKey,languageKey} from '../services/session';
import {tr,language,localizedMessage} from '../../localization';
import {Text} from '../../typography';
import {Loading} from '../../Loading';
import {styles} from '../theme/styles';
import {colors} from '../theme/tokens';
import {modules} from '../domain/modules';
import {isDirty} from '../domain/presentation';
import {defaultRecordOptions,effectiveAssignment} from '../features/records/model';
import {labels} from '../features/auth/labels';
import LoginScreen from '../features/auth/LoginScreen';
import PasswordChangeScreen from '../features/auth/PasswordChangeScreen';
import RecoveryScreen from '../features/auth/RecoveryScreen';
import RecordsScreen from '../features/records/RecordsScreen';
import RecordDetailScreen from '../features/records/RecordDetailScreen';
import RecordManagementScreen from '../features/records/RecordManagementScreen';
import {canManageRecords,managementText} from '../features/records/management';
import ProfileSettings from '../../ProfileSettings';
import AppHeader from '../navigation/AppHeader';
import BottomNavigation from '../navigation/BottomNavigation';
import NotificationScreen from '../features/notifications/NotificationScreen';
import {useNotifications} from '../features/notifications/useNotifications';
const DEVELOPMENT=typeof __DEV__!=='undefined'&&__DEV__;
const DEMO=defaultServer(process.env.EXPO_PUBLIC_API_URL,DEVELOPMENT);
export default function FieldOpsApp({lang,setLang}){
 const[server,setServer]=useState(DEMO),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[field,setField]=useState(''),[token,setToken]=useState(''),[user,setUser]=useState(null),[workspace,setWorkspace]=useState(''),[records,setRecords]=useState([]),[summary,setSummary]=useState(null),[search,setSearch]=useState(''),[selected,setSelected]=useState(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[oldPassword,setOldPassword]=useState(''),[newPassword,setNewPassword]=useState(''),[confirmPassword,setConfirmPassword]=useState(''),[tab,setTab]=useState('mine'),[filter,setFilter]=useState(''),[page,setPage]=useState(1),[total,setTotal]=useState(0),[loading,setLoading]=useState(true),[reason,setReason]=useState(''),[fieldNote,setFieldNote]=useState(''),[detailTab,setDetailTab]=useState('overview'),[restoring,setRestoring]=useState(true),[opening,setOpening]=useState(null),[signingOut,setSigningOut]=useState(false),[restoreError,setRestoreError]=useState(''),[connectionError,setConnectionError]=useState(''),[lastLoaded,setLastLoaded]=useState(null),[searchTerm,setSearchTerm]=useState(''),[stale,setStale]=useState(false),[workspaceOpen,setWorkspaceOpen]=useState(false),[routeRevision,setRouteRevision]=useState(0),[metric,setMetric]=useState('');
 const [recordOptions,setRecordOptions]=useState(defaultRecordOptions),[management,setManagement]=useState(null),[notificationsOpen,setNotificationsOpen]=useState(false);
 const listIdentity=useRef(''),summaryCache=useRef(null);
 const loginLock=useRef(false);
 const detailId=useRef(0);
 const loadId=useRef(0),activeToken=useRef(token);activeToken.current=token;
 useEffect(()=>{const timer=setTimeout(()=>{setSearchTerm(search);setPage(1)},300);return()=>clearTimeout(timer)},[search]);
 const clearSession=async(message='')=>{setNotificationsOpen(false);activeToken.current='';loadId.current++;detailId.current++;setToken('');setUser(null);setWorkspaceOpen(false);setWorkspace('');setTab('home');setPassword('');setOldPassword('');setNewPassword('');setConfirmPassword('');setFieldNote('');setReason('');setSelected(null);setManagement(null);setRecords([]);setSummary(null);setSearch('');setSearchTerm('');setFilter('');setMetric('');setRecordOptions(defaultRecordOptions);listIdentity.current='';summaryCache.current=null;setPage(1);setTotal(0);setOpening(null);setLoading(false);setConnectionError('');setRestoreError('');setStale(false);setLastLoaded(null);setError(message);try{await SecureStore.deleteItemAsync(sessionKey)}catch{}};
 const call=async(path,method='GET',body,credential=token)=>{try{
  const data=await requestApi(server,path,method,body,credential);
  if(credential!==activeToken.current)throw Error('Session expired');setConnectionError('');return data;
 }catch(e){if(credential===activeToken.current){if(e.status===401&&credential)await clearSession('Session expired');else if(isConnectionError(e)){setConnectionError(e.message);setStale(true)}}throw e}};
 const noticeState=useNotifications(user,token,call,routeRevision,()=>{if(!selected&&!management)setNotificationsOpen(true)});
 const downloadCsv=async(path)=>{const credential=token;try{const data=await requestCsv(server,path,credential);if(credential!==activeToken.current)throw Error('Session expired');setConnectionError('');return data}catch(e){if(credential===activeToken.current){if(e.status===401&&credential)await clearSession('Session expired');else if(isConnectionError(e)){setConnectionError(e.message);setStale(true)}}throw e}};
 const restore=async()=>{setRestoring(true);setRestoreError('');try{
  const storedLanguage=await SecureStore.getItemAsync(languageKey);if(storedLanguage)setLang(language(storedLanguage));
  const saved=await SecureStore.getItemAsync(sessionKey);if(!saved)return;
  const session=parseStoredSession(saved);if(!session){await clearSession();return}
  const endpoint=normalizeEndpoint(session.server,DEVELOPMENT),configured=normalizeEndpoint(DEMO,DEVELOPMENT);
  if(!endpoint||(!DEVELOPMENT&&endpoint!==configured)){await clearSession();setServer(DEMO);return}
  setServer(endpoint);const data=await requestApi(endpoint,'/me','GET',undefined,session.token);
  activeToken.current=session.token;setToken(session.token);setUser(data.user);setTab(startTab(data.user.role));setWorkspaceOpen(false);setLang(language(data.user.locale));setWorkspace(data.modules[0]);setConnectionError('');setStale(false);
 }catch(e){if(e.status===401)await clearSession('Session expired');else setRestoreError(e.message||'Connection unavailable')}finally{setRestoring(false)}};
 useEffect(()=>{prepareHandoverCache().catch(()=>{});prepareTransferCache().catch(()=>{});prepareAttachmentCache().catch(()=>{});restore()},[]);
 const refresh=async(key=workspace,term=searchTerm,currentPage=page)=>{if(!key||!isRecordRoute(tab,workspaceOpen))return;const id=++loadId.current,assignment=effectiveAssignment(user?.role,tab,metric||recordOptions.date,recordOptions.assignment),path=mobileRecordListPath(key,{search:term,status:filter,assignment,page:currentPage,metric,sort:recordOptions.sort,fieldValue:recordOptions.fieldValue,archive:recordOptions.archive,date:recordOptions.date});const changed=listIdentity.current!==path;if(changed){listIdentity.current=path;setRecords([]);setTotal(0);setLastLoaded(null);setStale(false)}setLoading(true);try{const [r,s]=await Promise.all([call(path),metric?Promise.resolve(null):changed&&summaryCache.current?.key===key?Promise.resolve(summaryCache.current.data):call(`/${key}/summary`).catch(()=>null)]);if(id!==loadId.current)return;const maxPage=Math.max(1,Math.ceil(r.total/20));if(currentPage>maxPage){setPage(maxPage);return}setRecords(r.records);if(s)summaryCache.current={key,data:s};setSummary(s);setTotal(r.total);setError('');setStale(false);setLastLoaded(Date.now())}catch(e){if(id===loadId.current){setError(e.message);setStale(true)}}finally{if(id===loadId.current)setLoading(false)}};
 useEffect(()=>{if(token&&workspace&&!user?.must_change_password)refresh();return()=>{loadId.current++}},[token,workspace,user?.must_change_password,tab,workspaceOpen,filter,metric,page,searchTerm,recordOptions]);
 const recoveryRef=useRef(null),recoveryLock=useRef(false);
 const recoverConnection=async()=>{if(!token||recoveryLock.current)return;recoveryLock.current=true;const credential=token;try{const next=await call('/me','GET',undefined,credential);if(credential!==activeToken.current)return;if(next.user.role!==user.role||next.user.module!==user.module||next.user.must_change_password){await clearSession('Session expired');return}setConnectionError('');summaryCache.current=null;setRouteRevision(v=>v+1);if(isRecordRoute(tab,workspaceOpen))await refresh();}catch{}finally{recoveryLock.current=false}};
 recoveryRef.current=recoverConnection;
 useEffect(()=>{if(!token)return;const sub=AppState.addEventListener('change',s=>{if(s==='active')recoveryRef.current?.()});return()=>sub.remove()},[token]);
 const switchTab=next=>{if(!canNavigate(user?.role,next)||next===tab&&!(next==='workspaces'&&workspaceOpen))return;loadId.current++;detailId.current++;setWorkspaceOpen(false);setOpening(null);setLoading(isRecordRoute(next,false));setTab(next);setPage(1);setFilter('');setMetric('');setRecordOptions(defaultRecordOptions);listIdentity.current='';summaryCache.current=null;setSearch('');setSearchTerm('');setStale(false);setLastLoaded(null);setSelected(null);setManagement(null);setRecords([]);setSummary(null);setError('');setTotal(0)};
 const openRecord=async row=>{const id=++detailId.current;setOpening(row.id);try{const latest=await call(`/${workspace}/records/${row.id}`);if(id!==detailId.current)return;setSelected(latest);setStatus(latest.status);setReason('');setFieldNote(latest.payload?.field_note||'');setDetailTab('overview')}catch(e){if(id===detailId.current)Alert.alert(tt("Could not open record"),localizedMessage(lang,e.message))}finally{if(id===detailId.current)setOpening(null)}};
 const login=async()=>{if(loginLock.current)return;const endpoint=normalizeEndpoint(server,DEVELOPMENT);if(!endpoint||(!DEVELOPMENT&&endpoint!==normalizeEndpoint(DEMO,false))){setError('Use a valid secure server address.');return}loginLock.current=true;setBusy(true);setError('');let result;
 try{result=await requestApi(endpoint,'/login','POST',{email:email.trim(),password,field});const localeResult=await requestApi(endpoint,'/me/locale','PATCH',{locale:lang},result.token);
  const next=startTab(result.user.role);if(!next)throw Error('Workspace access denied');
  await SecureStore.setItemAsync(sessionKey,JSON.stringify({server:endpoint,token:result.token}));
  activeToken.current=result.token;setServer(endpoint);setToken(result.token);setUser(localeResult.user);setConnectionError('');setStale(false);setTab(next);setWorkspaceOpen(false);setWorkspace(result.user.role==='admin'?(field||'operations'):result.user.module);setPassword('');
 }catch(e){if(result?.token)requestApi(endpoint,'/logout','POST',undefined,result.token).catch(()=>{});setError(e.message)}finally{loginLock.current=false;setBusy(false)}};
 const logout=async()=>{if(signingOut)return;setSigningOut(true);try{await call('/logout','POST')}catch{}finally{await clearSession();setSigningOut(false)}};
 const update=async()=>{if(stale||connectionError){Alert.alert(tt('Connection unavailable'),tt('Reconnect and reload this record before editing.'));return}setBusy(true);try{await call(`/${workspace}/records/${selected.id}`,'PATCH',{status,version:selected.version,field_note:fieldNote,...(selected.reason_statuses?.includes(status)?{reason}:{})});await openRecord(selected);await refresh();setRouteRevision(v=>v+1)}catch(e){if(e.code==='VERSION_CONFLICT'){Alert.alert(tt("Record changed"),localizedMessage(lang,e.message),[{text:tt('Keep reviewing'),style:'cancel'},{text:tt('Reload latest'),onPress:()=>{if(e.latest?.archived_at){setSelected(null);setManagement(null);refresh()}else{openRecord(e.latest)}}}])}else if(e.status===403||e.status===404){Alert.alert(tt("Access changed"),localizedMessage(lang,e.message));setSelected(null);setManagement(null);refresh()}else Alert.alert(tt("Could not update"),localizedMessage(lang,e.message))}finally{setBusy(false)}};
 const t=key=>labels[lang]?.[key]||labels.en[key],tt=value=>tr(lang,value);
 const openManagement=mode=>{if(!canManageRecords(user,workspace)||stale||connectionError||busy)return;const start=()=>setManagement(mode);if(mode!=='create'&&isDirty(selected,status,fieldNote,reason))Alert.alert(tt('Discard changes?'),tt('Your unsaved changes will be lost.'),[{text:tt('Keep editing'),style:'cancel'},{text:tt('Discard'),style:'destructive',onPress:()=>{setStatus(selected.status);setFieldNote(selected.payload?.field_note||'');setReason('');start()}}]);else start()};
 const managementSaved=mode=>{setManagement(null);setSelected(null);summaryCache.current=null;setRouteRevision(v=>v+1);refresh();Alert.alert(managementText(lang,mode==='archive'?'Record archived':mode==='restore'?'Record restored':mode==='assign'?'Assignment saved.':'Record saved.',tr))};
 const closeRecord=()=>{if(!selected||busy)return;if(isDirty(selected,status,fieldNote,reason))Alert.alert(tt('Discard changes?'),tt('Your unsaved changes will be lost.'),[{text:tt('Keep editing'),style:'cancel'},{text:tt('Discard'),onPress:()=>setSelected(null)}]);else setSelected(null)};

 const switchWorkspace=(k,dashboardMetric='')=>{if(user?.role!=='admin'||!Object.hasOwn(modules,k))return;if(k===workspace&&tab==='workspaces'&&workspaceOpen&&dashboardMetric===metric)return;setTab('workspaces');setWorkspaceOpen(true);detailId.current++;loadId.current++;setOpening(null);setLoading(true);setWorkspace(k);setMetric(dashboardMetric);setRecordOptions(defaultRecordOptions);listIdentity.current='';summaryCache.current=null;setSelected(null);setManagement(null);setPage(1);setSearch('');setSearchTerm('');setFilter('');setRecords([]);setSummary(null);setLastLoaded(null);setStale(false);setError('');setTotal(0)};
 const openFiltered=({metric:nextMetric='all',status:nextStatus='',search:nextSearch=''})=>{const next=user?.role==='employee'?'mine':'records';if(!canNavigate(user?.role,next))return;switchTab(next);setMetric(nextMetric);setRecordOptions(defaultRecordOptions);setFilter(nextStatus);setSearch(nextSearch);setSearchTerm(nextSearch);setPage(1)};
 const changePassword=async()=>{if(newPassword!==confirmPassword){setError('Passwords do not match');return}setBusy(true);try{const result=await call('/change-password','POST',{currentPassword:oldPassword,newPassword});setUser(result.user);setOldPassword('');setNewPassword('');setConfirmPassword('');setError('')}catch(e){setError(e.message)}finally{setBusy(false)}};
 const openNotice=async notice=>{if(!user||user.role!=='admin'&&notice.module!==user.module||!Object.hasOwn(modules,notice.module))throw Error('Workspace access denied');const latest=await call('/'+notice.module+'/records/'+notice.record_id);if(user.role==='employee'&&(latest.archived_at||String(latest.assigned_to)!==String(user.id)))throw Error('Assignment changed; return to My work');setNotificationsOpen(false);if(user.role==='admin')switchWorkspace(notice.module);else switchTab(user.role==='employee'?'mine':'records');setSelected(latest);setStatus(latest.status);setReason('');setFieldNote(latest.payload?.field_note||'');setDetailTab('overview')};
 const goBack=()=>{const next=backDestination(user?.role,tab,workspaceOpen);if(!next)return false;if(next.tab===tab){loadId.current++;detailId.current++;setWorkspaceOpen(false);setSelected(null);setManagement(null);setOpening(null);setRecords([]);setSummary(null);setLoading(false)}else switchTab(next.tab);return true};
 useEffect(()=>{if(!user||user.must_change_password||selected||management||notificationsOpen)return;const sub=BackHandler.addEventListener('hardwareBackPress',goBack);return()=>sub.remove()},[user,tab,workspaceOpen,selected,management,notificationsOpen]);
 const top=<AppHeader lang={lang} user={user} tab={tab} workspace={workspace} workspaceOpen={workspaceOpen} signingOut={signingOut} logout={logout} onProfile={()=>switchTab('profile')} onBack={goBack} unread={noticeState.data.unread} onNotifications={()=>setNotificationsOpen(true)}/>;
 if(restoring)return <View style={styles.safe}><Loading lang={lang} screen label="Restoring your session…"/></View>;
 if(restoreError)return <RecoveryScreen lang={lang} top={top} restoreError={restoreError} restore={restore} clearSession={clearSession}/>;
 if(user?.must_change_password)return <PasswordChangeScreen {...{lang,top,busy,error,oldPassword,setOldPassword,newPassword,setNewPassword,confirmPassword,setConfirmPassword,changePassword}}/>;
 if(!user)return <LoginScreen {...{lang,setLang,top,email,setEmail,password,setPassword,field,setField,server,setServer,error,busy,login}}/>;
 return <View style={styles.safe}>{top}
 {connectionError&&<View style={styles.connection}><Text accessibilityLiveRegion="polite" style={styles.error}>{localizedMessage(lang,connectionError)} {tt('Changes are not queued offline.')}</Text><Pressable style={styles.touch} onPress={recoverConnection}><Text style={styles.refresh}>{tt('Retry connection')}</Text></Pressable></View>}
 <View style={styles.routeBody}>{tab==='profile'?<ProfileSettings key={user.id} user={user} lang={lang} switchTab={switchTab} revision={routeRevision} connectionError={connectionError} workspaceLabel={user.role==='admin'?'All workspaces':modules[user.module]?.label} call={call} onUser={value=>{setUser(value);setLang(language(value.locale));SecureStore.setItemAsync(languageKey,language(value.locale)).catch(()=>{})}} logout={logout} signingOut={signingOut}/>:tab==='home'||tab==='overview'?<RoleHome key={user.id+'-'+tab} {...{lang,user,workspace,call,switchTab}} openWorkspace={switchWorkspace} openFiltered={openFiltered} revision={routeRevision}/>:tab==='workspaces'&&!workspaceOpen?<WorkspaceDirectory lang={lang} openWorkspace={switchWorkspace}/>:tab==='team'&&user.role!=='employee'?<TeamDirectory key={user.id} {...{lang,user,call,connectionError}} revision={routeRevision} onChanged={()=>{summaryCache.current=null;setRouteRevision(v=>v+1)}}/>:tab==='activity'&&user.role!=='employee'?<ActivityScreen key={user.id} {...{lang,user,workspace,call}} revision={routeRevision}/>:isRecordRoute(tab,workspaceOpen)?<RecordsScreen {...{lang,user,workspace,switchWorkspace,loading,summary,search,setSearch,searchTerm,setSearchTerm,page,setPage,refresh,filter,setFilter,metric,setMetric,tab,error,stale,lastLoaded,records,opening,connectionError,openRecord,total,recordOptions,setRecordOptions,openManagement,call,routeRevision,downloadCsv,onTransferChanged:()=>{summaryCache.current=null;setRouteRevision(v=>v+1);refresh()}}}/>:null}</View>
 <BottomNavigation lang={lang} role={user.role} tab={tab} switchTab={switchTab}/>
 {notificationsOpen&&<NotificationScreen key={user.id} lang={lang} state={noticeState} call={call} close={()=>setNotificationsOpen(false)} onRecord={openNotice}/>}
 {selected&&!management&&<RecordDetailScreen {...{lang,user,selected,closeRecord,busy,detailTab,setDetailTab,call,status,setStatus,reason,setReason,fieldNote,setFieldNote,stale,connectionError,refresh,openRecord,update,openManagement,onAttachmentChanged:()=>setRouteRevision(v=>v+1)}}/>}
 {management&&<RecordManagementScreen key={management+'-'+(selected?.id??'new')} lang={lang} user={user} module={workspace} record={management==='create'?null:selected} mode={management} call={call} close={()=>{setManagement(null);setSelected(null);refresh()}} onSaved={managementSaved} connectionError={connectionError} stale={stale}/>}
 </View>;
}
