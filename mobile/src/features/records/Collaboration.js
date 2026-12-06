import React,{useRef,useState} from 'react';
import {View} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {tr,formatKabul} from '../../../localization';
import {ActionButton,Card,ErrorMessage} from '../../components/ui';
import {styles} from '../../theme/styles';
import {spacing,colors} from '../../theme/tokens';
import {useRemote} from '../../services/useRemote';
import {collaborationText,collaborationPath,validNote} from './collaboration-model';
export default function Collaboration({record,call,lang,stale,connectionError}){
 const tt=k=>collaborationText(lang,k,tr),path=collaborationPath(record),[revision,setRevision]=useState(0),[note,setNote]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[updated,setUpdated]=useState(null),lock=useRef(false);
 const state=useRemote(path,call,revision,{retainOnError:false}),data=updated||state.data,blocked=busy||stale||!!connectionError||state.loading||!!state.error||!!error;
 const reload=()=>{setUpdated(null);setError('');setRevision(v=>v+1)};
 const send=async action=>{if(lock.current||blocked||!data?.canWrite||!validNote(action,note))return;lock.current=true;setBusy(true);setError('');try{setUpdated(await call(path,'POST',{action,note,version:data.version,reviewId:data.review?.id}));setNote('')}catch(e){setUpdated(null);setError(e.message)}finally{lock.current=false;setBusy(false)}};
 return <View style={{gap:spacing.md}}><Text style={styles.detail}>{tt('Review applies to this record version only.')}</Text><ErrorMessage message={tt(error||state.error)}/><ActionButton label={tr(lang,'Refresh')} variant="secondary" disabled={busy||state.loading} onPress={reload}/>{state.loading?<Text>{tr(lang,'Loading data')}…</Text>:data&&!error&&!state.error?<><Card style={{gap:spacing.sm}}><Text style={styles.label}>{tt(data.review?.action||'No review for this version.')}</Text>{data.canWrite&&<><TextInput accessibilityLabel={tt('Review note or comment')} placeholder={tt('Review note or comment')} value={note} onChangeText={setNote} multiline maxLength={500} editable={!blocked} style={[styles.input,{minHeight:88,textAlignVertical:'top',paddingTop:spacing.sm,marginBottom:0}]}/><Text style={styles.detail}>{tt('Do not include passwords or sensitive personal details.')}</Text>{[['comment','Add comment',true],['request','Request review',data.canRequest],['approve','Approve review',data.canDecide],['reject','Request changes',data.canDecide]].filter(x=>x[2]).map(([action,label])=><ActionButton key={action} lang={lang} label={tt(label)} variant="secondary" disabled={blocked||!validNote(action,note)} onPress={()=>send(action)}/>)}</>}</Card><Text style={styles.label}>{tt('Recent collaboration activity')}</Text>{data.events.length?data.events.map(e=><Card key={e.id} style={{gap:spacing.xs}}><Text style={{color:colors.text,fontWeight:'700'}}>{tt(e.action)}</Text><Text style={styles.detail}>{tr(lang,e.actor)} · {formatKabul(lang,e.created_at)}</Text>{e.note&&<Text selectable>{e.note}</Text>}</Card>):<Text>{tt('No collaboration activity yet.')}</Text>}</>:null}</View>;
}
