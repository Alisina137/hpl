import React,{useEffect,useState} from 'react';
import {ScrollView,StyleSheet} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {tr,formatKabul} from '../../../localization';
import {modules} from '../../domain/modules';
import {useRemote} from '../../services/useRemote';
import {Page,RouteResult,Pagination} from '../../components/RoutePage';
import {Card,ChoiceChip,EmptyState,LogicalRow} from '../../components/ui';
import {styles as base} from '../../theme/styles';
import {colors,spacing} from '../../theme/tokens';
export default function TeamDirectory({lang,user,call,revision=0}){
 const admin=user.role==='admin',tt=value=>tr(lang,value);
 const [scope,setScope]=useState(admin?'all':user.module),[search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0);
 useEffect(()=>{const timer=setTimeout(()=>{setQuery(search);setPage(1)},300);return()=>clearTimeout(timer)},[search]);
 const state=useRemote('/users/directory?module='+encodeURIComponent(scope)+'&q='+encodeURIComponent(query)+'&page='+page,call,revision+':'+refresh),retry=()=>setRefresh(v=>v+1);
 return <Page lang={lang} title={tt('Team')} description={tt('Browse staff and workspace access.')} loading={state.loading} refresh={retry}>
 {admin&&<ScrollView horizontal showsHorizontalScrollIndicator={false}>{[['all','All accounts'],['accounts','Administrators'],...Object.entries(modules).map(([key,item])=>[key,item.label])].map(([key,label])=><ChoiceChip key={key} label={tt(label)} selected={scope===key} onPress={()=>{setScope(key);setPage(1)}}/>)}</ScrollView>}
 <TextInput accessibilityLabel={tt('Search members')} value={search} onChangeText={setSearch} placeholder={tt('Search name or email')} style={base.search}/>
 <RouteResult lang={lang} state={state} retry={retry}>{state.data?.members?.length?state.data.members.map(member=><Card key={member.id}><LogicalRow lang={lang}><Text style={styles.name}>{member.name}</Text><Text style={[styles.caption,{color:member.active?colors.primary:colors.danger}]}>{tt(member.active?'Active':'Deactivated')}</Text></LogicalRow><Text ltr style={styles.caption}>{member.email}</Text><Text style={styles.caption}>{tt(member.role)} · {tt(member.role==='admin'?'All workspaces':modules[member.module]?.label)}</Text>{member.must_change_password&&<Text style={styles.caption}>{tt('Password change required')}</Text>}<Text style={styles.caption}>{tt('Last recorded activity')}: {formatKabul(lang,member.last_activity_at)}</Text></Card>):<EmptyState title={tt('No members match these filters.')}/>}<Pagination lang={lang} data={state.data} loading={state.loading} onPage={setPage}/></RouteResult></Page>;
}
const styles=StyleSheet.create({name:{fontSize:16,fontWeight:'700',color:colors.text,flex:1},caption:{color:colors.muted,fontSize:13,marginTop:spacing.xs,lineHeight:20}});
