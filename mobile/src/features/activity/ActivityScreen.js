import React,{useState} from 'react';
import {ScrollView,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {tr,auditAction,formatKabul} from '../../../localization';
import {modules} from '../../domain/modules';
import {useRemote} from '../../services/useRemote';
import {Page,RouteResult,Pagination} from '../../components/RoutePage';
import {Card,ChoiceChip,EmptyState} from '../../components/ui';
import {colors,spacing} from '../../theme/tokens';
export default function ActivityScreen({lang,user,workspace,call,revision=0}){
 const admin=user.role==='admin',tt=value=>tr(lang,value),[scope,setScope]=useState(admin?workspace:user.module),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0);
 const state=useRemote((scope==='accounts'?'/account-activity':'/'+scope+'/activity')+'?page='+page,call,revision+':'+refresh),retry=()=>setRefresh(v=>v+1);
 return <Page lang={lang} title={tt('Activity')} description={tt('Review recorded changes, staff actions and data transfers. All times are Kabul local time.')} loading={state.loading} refresh={retry}>
 {admin&&<ScrollView horizontal showsHorizontalScrollIndicator={false}>{[...Object.entries(modules).map(([key,item])=>[key,item.label]),['accounts','Administrators']].map(([key,label])=><ChoiceChip key={key} label={tt(label)} selected={scope===key} onPress={()=>{setScope(key);setPage(1)}}/>)}</ScrollView>}
 <RouteResult lang={lang} state={state} retry={retry}>{state.data?.events?.length?state.data.events.map(event=><Card key={event.id}><Text style={styles.title}>{auditAction(lang,event.action)}</Text><Text style={styles.caption}>{event.actor||tt('Staff member')}{event.actor_role?' · '+tt(event.actor_role):''}</Text><Text style={styles.caption}>{formatKabul(lang,event.created_at)}</Text>{event.external_key&&<Text ltr style={styles.caption}>{event.external_key}</Text>}</Card>):<EmptyState title={tt('No recorded activity yet.')}/>}<Pagination lang={lang} data={state.data} loading={state.loading} onPage={setPage}/></RouteResult></Page>;
}
const styles=StyleSheet.create({title:{fontSize:16,fontWeight:'700',color:colors.text},caption:{fontSize:13,lineHeight:20,color:colors.muted,marginTop:spacing.xs}});
