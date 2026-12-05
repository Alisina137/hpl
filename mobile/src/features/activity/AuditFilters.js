import React,{useState} from 'react';
import {View,ScrollView,StyleSheet} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {tr,isRTL,formatNumber} from '../../../localization';
import {Card,ChoiceChip,ActionButton,ErrorMessage} from '../../components/ui';
import {styles as base} from '../../theme/styles';
import {colors,spacing} from '../../theme/tokens';
import {eventKinds,defaultAuditFilters,validateAuditFilters,normalizeAuditFilters,auditText} from './model';
export default function AuditFilters({lang,draft,setDraft,onApply,onClear,actors=[],counts,recordOnly=false,employee=false}){
 const [open,setOpen]=useState(false),tt=k=>auditText(lang,k,tr),rtl=isRTL(lang),error=validateAuditFilters(draft),patch=(k,v)=>setDraft(d=>({...d,[k]:v}));
 const chips=(items,key)=><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips,rtl&&styles.reverse]}>{items.map(([k,label])=><ChoiceChip key={k} label={label} selected={draft[key]===k} onPress={()=>patch(key,k)}/>)}</ScrollView>;
 return <Card style={styles.stack}><ActionButton variant="secondary" label={tt('Filters')+(open?' −':' +')} onPress={()=>setOpen(v=>!v)}/>
 {counts&&<><Text style={styles.caption}>{tt('Event totals for this workspace (before filters)')}</Text><View style={[styles.chips,styles.wrap,rtl&&styles.reverse]}>{eventKinds.slice(1).filter(([k])=>counts[k]>0).map(([k,label])=><ChoiceChip key={k} label={tt(label)+' · '+formatNumber(lang,counts[k])} selected={draft.kind===k} onPress={()=>{const next={...defaultAuditFilters,kind:k};setDraft(next);onApply(next)}}/>)}</View></>}
 {open&&<><Text style={styles.label}>{tt('All events')}</Text>{chips(eventKinds.filter(([k])=>!employee||['all','record','status','assignment','archive','import','other'].includes(k)).map(([k,label])=>[k,tt(label)]),'kind')}
 {!recordOnly&&<><Text style={styles.label}>{tt('Choose actor')}</Text>{chips([['',tt('All actors')],...actors.slice(0,100).map(a=>[String(a.id),a.name])],'actor')}<TextInput accessibilityLabel={tt('Actor ID')} placeholder={tt('Actor ID')} value={draft.actor} onChangeText={v=>patch('actor',v)} maxLength={15} keyboardType="number-pad" style={base.search}/><TextInput accessibilityLabel={tt('Record ID')} placeholder={tt('Record ID')} value={draft.record} onChangeText={v=>patch('record',v)} maxLength={15} keyboardType="number-pad" style={base.search}/></>}
 {['from','to'].map(k=><View key={k}><Text style={styles.label}>{tt(k==='from'?'From date':'To date')}</Text><TextInput accessibilityLabel={tt(k==='from'?'From date':'To date')} placeholder="YYYY-MM-DD" value={draft[k]} onChangeText={v=>patch(k,v)} maxLength={10} autoCapitalize="none" style={base.search}/></View>)}
 {error?<ErrorMessage message={tt(error)}/>:null}<ActionButton label={tt('Apply filters')} disabled={!!error} onPress={()=>onApply(normalizeAuditFilters(draft))}/><ActionButton label={tt('Clear filters')} variant="secondary" onPress={onClear}/></>}</Card>
}
const styles=StyleSheet.create({stack:{gap:spacing.sm},chips:{flexDirection:'row',alignItems:'center',gap:4},reverse:{flexDirection:'row-reverse'},wrap:{flexWrap:'wrap'},caption:{fontSize:12,color:colors.muted},label:{fontSize:14,fontWeight:'700',color:colors.text}});
