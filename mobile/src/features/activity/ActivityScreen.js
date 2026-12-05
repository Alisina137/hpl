import React,{useState} from 'react';
import {ScrollView,View,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {tr,formatNumber} from '../../../localization';
import {modules} from '../../domain/modules';
import {useRemote} from '../../services/useRemote';
import {Page,RouteResult,Pagination} from '../../components/RoutePage';
import {ChoiceChip,EmptyState} from '../../components/ui';
import {colors,spacing} from '../../theme/tokens';
import AuditEventCard from './AuditEventCard';
import AuditFilters from './AuditFilters';
import {auditPath,defaultAuditFilters,auditText} from './model';
export default function ActivityScreen({lang,user,workspace,call,revision=0}){
 const admin=user.role==='admin',tt=k=>auditText(lang,k,tr),[scope,setScope]=useState(admin?workspace:user.module),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0),[draft,setDraft]=useState(defaultAuditFilters),[applied,setApplied]=useState(defaultAuditFilters);
 const state=useRemote(auditPath(scope,applied,page),call,revision+':'+refresh,{retainOnError:false}),retry=()=>setRefresh(v=>v+1),apply=f=>{setApplied(f);setDraft(f);setPage(1)},clear=()=>apply(defaultAuditFilters);
 return <Page lang={lang} title={tt('Activity timeline')} description={tt('Review recorded changes, staff actions and data transfers. All times are Kabul local time.')} loading={state.loading} refresh={retry}>
 {admin&&<ScrollView horizontal showsHorizontalScrollIndicator={false}>{[...Object.entries(modules).map(([key,item])=>[key,item.label]),['accounts','Administrators']].map(([key,label])=><ChoiceChip key={key} label={tt(label)} selected={scope===key} onPress={()=>{setScope(key);clear()}}/>)}</ScrollView>}
 <AuditFilters key={scope} {...{lang,draft,setDraft}} onApply={apply} onClear={clear} actors={state.data?.actors} counts={state.data?.counts}/>
 <Text style={styles.caption}>{state.loading?'…':formatNumber(lang,state.data?.total??0)+' '+tt('events')}</Text>
 <RouteResult lang={lang} state={state} retry={retry}>{state.data?.events?.length?state.data.events.map(event=><AuditEventCard key={event.id} {...{lang,event}}/>):<EmptyState title={tt('No recorded activity yet.')}/>}<Pagination lang={lang} data={state.data} loading={state.loading} onPage={setPage}/></RouteResult></Page>
}
const styles=StyleSheet.create({caption:{fontSize:13,color:colors.muted}});
