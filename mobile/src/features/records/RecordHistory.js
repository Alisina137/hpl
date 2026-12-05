import React,{useState} from 'react';
import {View,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {tr} from '../../../localization';
import {HistorySkeleton} from '../../../Skeleton';
import {ActionButton,EmptyState} from '../../components/ui';
import {RouteResult,Pagination} from '../../components/RoutePage';
import {useRemote} from '../../services/useRemote';
import {colors,spacing} from '../../theme/tokens';
import AuditEventCard from '../activity/AuditEventCard';
import AuditFilters from '../activity/AuditFilters';
import {auditPath,defaultAuditFilters,auditText} from '../activity/model';
function HistoryList({record,call,lang,employee}){const tt=k=>auditText(lang,k,tr),[page,setPage]=useState(1),[revision,setRevision]=useState(0),[draft,setDraft]=useState(defaultAuditFilters),[applied,setApplied]=useState(defaultAuditFilters);
 const state=useRemote(auditPath(record.module,applied,page,record.id),call,revision,{retainOnError:false}),retry=()=>setRevision(v=>v+1),apply=f=>{setApplied(f);setDraft(f);setPage(1)};
 return <View style={styles.stack}><Text style={styles.title}>{tt('Record history')}</Text><AuditFilters {...{lang,draft,setDraft,employee}} recordOnly onApply={apply} onClear={()=>apply(defaultAuditFilters)}/><ActionButton label={tt('Refresh')} variant="secondary" onPress={retry} disabled={state.loading}/><RouteResult lang={lang} state={state} retry={retry} skeleton={<HistorySkeleton lang={lang}/>}>{state.data?.events?.length?state.data.events.map(event=><AuditEventCard key={event.id} {...{lang,event}}/>):<EmptyState title={tt('No recorded activity yet.')}/>}<Pagination lang={lang} data={state.data} loading={state.loading} onPage={setPage}/></RouteResult></View>
}
export default function RecordHistory({record,call,lang='en',employee=false}){return record.historyRestricted?<Text style={styles.caption}>{tr(lang,'History is available only for your currently assigned records.')}</Text>:<HistoryList key={record.module+'-'+record.id} {...{record,call,lang,employee}}/>}
const styles=StyleSheet.create({stack:{gap:spacing.md},title:{fontSize:18,fontWeight:'700',color:colors.text},caption:{fontSize:13,color:colors.muted}});
