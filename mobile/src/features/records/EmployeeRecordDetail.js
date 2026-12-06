import React,{useState} from 'react';
import {Alert,Modal,Platform,Pressable,SafeAreaView,ScrollView,View,StyleSheet} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {tr,isRTL,formatNumber,localizedFieldValue,formatKabul} from '../../../localization';
import {styles as base} from '../../theme/styles';
import {colors,spacing,radius} from '../../theme/tokens';
import {useAndroidBarPadding} from '../../components/ScreenFrame';
import {ActionButton,StatusBadge,ChoiceChip,ErrorMessage,Card,LogicalRow} from '../../components/ui';
import RecordHistory from './RecordHistory';
import Collaboration from './Collaboration';
import {collaborationText} from './collaboration-model';
import Attachments from '../attachments/Attachments';
import {attachmentText,canUseAttachments} from '../attachments/model';
import {canUpdateRecord} from '../../domain/presentation';
import {taskInfoFields,employeeUpdateBody,employeeDetailText} from './employee-detail-model';
import {workflowText} from './calendar-model';
export default function EmployeeRecordDetail({lang,user,selected,closeRecord,busy,detailTab,setDetailTab,call,status,setStatus,reason,setReason,fieldNote,setFieldNote,stale,connectionError,refresh,openRecord,update,onAttachmentChanged}){
 const tt=k=>employeeDetailText(lang,k,(l,v)=>workflowText(l,v,tr)),rtl=isRTL(lang),{top,bottom}=useAndroidBarPadding(),Area=Platform.OS==='android'?View:SafeAreaView;
 const [metadata,setMetadata]=useState(false),[reloading,setReloading]=useState(false),canEdit=canUpdateRecord(user,selected),blocked=busy||reloading||stale||!!connectionError,body=employeeUpdateBody(user,selected,status,fieldNote),fields=taskInfoFields(selected);
 const reload=()=>{if(busy||reloading)return;Alert.alert(tt('Discard changes?'),tt('Your unsaved changes will be lost.'),[{text:tt('Keep editing'),style:'cancel'},{text:tt('Reload latest'),onPress:async()=>{setReloading(true);try{await openRecord(selected,canEdit);await refresh()}finally{setReloading(false)}}}])};
 const save=()=>{if(blocked||!body)return;if(status!==selected.status)Alert.alert(tt('Save status change?'),tt(selected.status)+' → '+tt(status),[{text:tt('Cancel'),style:'cancel'},{text:tt('Save task update'),onPress:update}]);else update()};
 return <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={()=>{if(!reloading)closeRecord()}}><Area style={[base.overlay,Platform.OS==='android'&&{paddingTop:top+spacing.sm,paddingBottom:bottom}]}><View accessibilityViewIsModal style={styles.panel}>
  <View style={styles.header}><LogicalRow lang={lang}><View style={styles.main}><Text accessibilityRole="header" style={styles.title}>{selected.name}</Text><Text ltr style={styles.caption}>{selected.external_key}</Text></View><Pressable accessibilityRole="button" accessibilityLabel={tt('Close record details')} disabled={busy||reloading} onPress={closeRecord} style={base.touch}><Text style={base.close}>×</Text></Pressable></LogicalRow><LogicalRow lang={lang}><StatusBadge lang={lang} status={selected.status}/><Text style={styles.caption}>{canEdit?tt('Assigned to you'):tt('Read-only record')}</Text></LogicalRow>
   <View accessibilityRole="tablist" style={[styles.tabs,rtl&&styles.reverse]}>{['overview','history',...(canUseAttachments(user,selected)?['attachments','collaboration']:[])].map(k=><ChoiceChip key={k} role="tab" style={styles.tab} label={k==='collaboration'?collaborationText(lang,'Collaboration',tr):k==='attachments'?attachmentText(lang,'Attachments',tr):tt(k==='overview'?'Overview':'History')} selected={detailTab===k} disabled={busy||reloading} onPress={()=>setDetailTab(k)}/>)}</View>
  </View>
  <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
   {(stale||connectionError)&&<><ErrorMessage message={tt('Reconnect and reload this record before editing.')}/><ActionButton label={tt('Reload latest')} variant="secondary" busy={reloading} disabled={busy} onPress={reload}/></>}
   {detailTab==='history'?<RecordHistory employee lang={lang} key={selected.id+'-'+selected.version} record={selected} call={call}/>:detailTab==='collaboration'?<Collaboration key={selected.id+'-'+selected.version} record={selected} {...{lang,call,stale,connectionError}}/>:detailTab==='attachments'?<Attachments key={selected.module+'-'+selected.id} {...{lang,user,call,connectionError,stale}} record={selected} onChanged={onAttachmentChanged}/>:<>
    {canEdit&&<Card style={styles.card}><Text accessibilityRole="header" style={styles.heading}>{tt('Task update')}</Text><Text style={styles.label}>{tt('Choose next status')}</Text>
     <View style={[styles.tabs,rtl&&styles.reverse]}><ChoiceChip label={tt('Keep current status')} selected={status===selected.status} disabled={blocked} onPress={()=>{setStatus(selected.status);setReason('')}} style={styles.tab}/>{(selected.allowed_statuses||[]).map(s=><ChoiceChip key={s} label={tt(s)} selected={s===status} disabled={blocked} style={styles.tab} onPress={()=>{setStatus(s);setReason('')}}/>)}</View>
     {!selected.allowed_statuses?.length&&<Text style={styles.caption}>{tt('No further status change')}</Text>}
     <LogicalRow lang={lang}><Text style={styles.label}>{tt('Field note')}</Text><Text style={styles.caption}>{formatNumber(lang,fieldNote.length)} / {formatNumber(lang,1000)}</Text></LogicalRow>
     <TextInput accessibilityLabel={tt('Field note')} editable={!blocked} multiline maxLength={1000} value={fieldNote} onChangeText={setFieldNote} placeholder={tt('Add or update a field note')} style={[base.input,styles.note]}/>
     <ActionButton icon="save" lang={lang} label={tt('Save task update')} busy={busy} disabled={blocked||!body} onPress={save}/>
    </Card>}
    <Card style={styles.card}><Text accessibilityRole="header" style={styles.heading}>{tt('Task information')}</Text>{selected.privacyRestricted&&<Text style={styles.caption}>{tt('Private details are available only on records assigned to you.')}</Text>}{fields.length?fields.map(([key,label,value])=><View key={key} style={styles.field}><Text style={styles.caption}>{tt(label)}</Text><Text selectable style={styles.value}>{localizedFieldValue(lang,key,value)}</Text></View>):<Text style={styles.caption}>{tt('No additional task information')}</Text>}</Card>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:metadata}} onPress={()=>setMetadata(v=>!v)} style={styles.metadata}><Text style={styles.label}>{tt('Task metadata')}</Text><Text style={styles.caption}>{metadata?'−':'+'}</Text></Pressable>
    {metadata&&<Card style={styles.card}><Text style={styles.caption}>{tt('Created at')}: {formatKabul(lang,selected.created_at)}</Text><Text style={styles.caption}>{tt('Updated at')}: {formatKabul(lang,selected.updated_at)}</Text><Text style={styles.caption}>{tt('Version')}: {formatNumber(lang,selected.version)}</Text></Card>}
   </>}
  </ScrollView>
 </View></Area></Modal>
}
const styles=StyleSheet.create({panel:{backgroundColor:colors.canvas,maxHeight:'96%',borderTopLeftRadius:radius.sheet,borderTopRightRadius:radius.sheet,flexShrink:1},header:{paddingHorizontal:spacing.screen,paddingTop:spacing.md,paddingBottom:spacing.sm,borderBottomWidth:1,borderColor:colors.border,gap:spacing.sm,backgroundColor:colors.surface,borderTopLeftRadius:radius.sheet,borderTopRightRadius:radius.sheet},main:{flex:1,minWidth:0},title:{fontSize:24,fontWeight:'800',color:colors.text},caption:{fontSize:13,lineHeight:19,color:colors.muted},tabs:{flexDirection:'row',flexWrap:'wrap',gap:4},reverse:{flexDirection:'row-reverse'},tab:{marginEnd:0},content:{padding:spacing.screen,paddingBottom:spacing.screenBottom,gap:spacing.md},card:{padding:spacing.md,gap:spacing.md},heading:{fontSize:19,fontWeight:'800',color:colors.text},label:{fontSize:15,fontWeight:'700',color:colors.text},note:{marginBottom:0,minHeight:104,textAlignVertical:'top',paddingTop:10,backgroundColor:colors.surface},field:{gap:4,borderBottomWidth:1,borderColor:colors.border,paddingBottom:spacing.sm},value:{fontSize:16,lineHeight:22,color:colors.text},metadata:{minHeight:44,flexDirection:'row',alignItems:'center',justifyContent:'space-between',padding:spacing.sm}});
