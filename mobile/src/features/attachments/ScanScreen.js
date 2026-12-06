import React,{useRef,useState} from 'react';
import {Modal,Platform,SafeAreaView,View,ScrollView,StyleSheet} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {tr,localizedMessage} from '../../../localization';
import {useAndroidBarPadding} from '../../components/ScreenFrame';
import {ActionButton,Card,ErrorMessage} from '../../components/ui';
import {colors,spacing,radius} from '../../theme/tokens';
import {styles as base} from '../../theme/styles';
import {attachmentText,validScan} from './model';
import CameraPanel from './CameraPanel';
export default function ScanScreen({lang,module,call,close,openRecord}){const tt=k=>attachmentText(lang,k,tr),[code,setCode]=useState(''),[camera,setCamera]=useState(false),[matches,setMatches]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');const lock=useRef(false),{top,bottom}=useAndroidBarPadding(),Area=Platform.OS==='android'?View:SafeAreaView;
 const lookup=async value=>{if(lock.current)return;setCamera(false);setCode(String(value||'').slice(0,160));setMatches(null);setError('');if(!validScan(value)){setError('Scan a record ID or serial, not a web link');return}lock.current=true;setBusy(true);try{const result=await call('/'+module+'/scan-lookup?code='+encodeURIComponent(value.trim()));setMatches(result.matches)}catch(e){setError(e.message)}finally{setBusy(false);lock.current=false}};
 return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={()=>{if(!lock.current)close()}}><Area style={[base.overlay,Platform.OS==='android'&&{paddingTop:top+spacing.sm,paddingBottom:bottom}]}><View style={styles.panel}><ScrollView contentContainerStyle={styles.stack} keyboardShouldPersistTaps="handled"><Text accessibilityRole="header" style={styles.title}>{tt('Scan record label')}</Text>{camera?<CameraPanel lang={lang} mode="scan" onClose={()=>setCamera(false)} onResult={lookup}/>:<><ActionButton label={tt('Scan record label')} variant="secondary" disabled={busy} onPress={()=>setCamera(true)}/><TextInput ltr autoCapitalize="none" autoCorrect={false} style={base.search} value={code} maxLength={160} editable={!busy} onChangeText={v=>{setCode(v);setMatches(null)}} placeholder={tt('Enter record ID or inventory serial')} accessibilityLabel={tt('Enter record ID or inventory serial')}/><ActionButton label={tt('Find exact match')} busy={busy} disabled={!code.trim()} onPress={()=>lookup(code)}/></>}
 {error&&<ErrorMessage message={attachmentText(lang,error,localizedMessage)}/>}
 {matches&&!matches.length&&<Text>{tt('No matching active record in your scope.')}</Text>}{(matches||[]).map(r=><Card key={r.id} style={styles.stack}><Text style={styles.label}>{r.name}</Text><Text ltr>{r.external_key}</Text><Text>{tr(lang,r.status)}</Text><ActionButton label={tt('Open record')} onPress={()=>{close();openRecord(r)}}/></Card>)}<ActionButton label={tt('Cancel')} variant="secondary" disabled={busy} onPress={close}/></ScrollView></View></Area></Modal>
}
const styles=StyleSheet.create({panel:{backgroundColor:colors.canvas,maxHeight:'96%',borderTopLeftRadius:radius.sheet,borderTopRightRadius:radius.sheet,padding:spacing.card,flexShrink:1},stack:{gap:spacing.md},title:{fontSize:23,fontWeight:'800',color:colors.text},label:{fontWeight:'700',color:colors.text}});
