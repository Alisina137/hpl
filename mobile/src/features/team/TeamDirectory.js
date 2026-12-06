import React,{useEffect,useState} from 'react';
import {ScrollView,View,Pressable,StyleSheet} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {tr,formatKabul,formatNumber,isRTL} from '../../../localization';
import {modules} from '../../domain/modules';
import {useRemote} from '../../services/useRemote';
import {Page,RouteResult,Pagination} from '../../components/RoutePage';
import {Card,ChoiceChip,EmptyState,LogicalRow,ActionButton} from '../../components/ui';
import {styles as base} from '../../theme/styles';
import {colors,spacing,radius} from '../../theme/tokens';
import NavIcon from '../../navigation/NavIcon';
import AccountManagement from './AccountManagement';
import {accountRoles,directoryRoles,directoryPath,teamText} from './model';
export default function TeamDirectory({lang,user,call,revision=0,onChanged,connectionError}){
 const admin=user.role==='admin',tt=k=>teamText(lang,k,tr),rtl=isRTL(lang);
 const [scope,setScope]=useState(admin?'all':user.module),[search,setSearch]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1),[refresh,setRefresh]=useState(0),[status,setStatus]=useState('all'),[role,setRole]=useState('all'),[modal,setModal]=useState(null);
 useEffect(()=>{const timer=setTimeout(()=>{setQuery(search);setPage(1)},300);return()=>clearTimeout(timer)},[search]);
 const state=useRemote(directoryPath(scope,query,status,role,page),call,revision+':'+refresh),retry=()=>setRefresh(v=>v+1),changed=()=>{retry();onChanged?.()};
 const clearFilters=()=>{setScope(admin?'all':user.module);setSearch('');setQuery('');setPage(1);setStatus('all');setRole('all')};
 const chips=(items,value,set)=><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips,rtl&&styles.reverse]}>{items.map(([key,label])=><ChoiceChip key={key} label={tt(label)} selected={value===key} onPress={()=>{set(key);setPage(1)}}/>)}</ScrollView>;
 return <><Page lang={lang} title={tt('Staff management')} description={tt('Browse staff and workspace access.')} loading={state.loading} refresh={retry}>
 {!!accountRoles(user).length&&<ActionButton label={tt('Create account')} disabled={!!connectionError} onPress={()=>setModal({create:true})}/>}
 {admin&&chips([['all','All accounts'],['accounts','Administrators'],...Object.entries(modules).map(([key,item])=>[key,item.label])],scope,v=>{setScope(v);setRole('all')})}
 <TextInput accessibilityLabel={tt('Search members')} value={search} onChangeText={setSearch} maxLength={100} placeholder={tt('Search name or email')} style={base.search}/>
 {chips([['all','All statuses'],['active','Active'],['inactive','Deactivated'],['pending','Pending password change']],status,setStatus)}
 {chips(directoryRoles(user,scope).map(k=>[k,k==='all'?'All roles':k]),role,setRole)}
 {(scope!==(admin?'all':user.module)||search||status!=='all'||role!=='all')&&<ActionButton label={tt('Clear filters')} variant="secondary" onPress={clearFilters}/>}
 {state.data&&!state.loading&&!state.error&&<Text style={styles.caption}>{tt('Matching accounts')}: {formatNumber(lang,state.data.total)}</Text>}
 <RouteResult lang={lang} state={state} retry={retry}>{state.data?.members?.length?state.data.members.map(member=><Pressable key={member.id} accessibilityRole="button" accessibilityLabel={tt('Member details')+' '+member.name} disabled={state.loading||search!==query||!!state.error||!!connectionError} onPress={()=>setModal({member})}><Card><LogicalRow lang={lang}><View style={styles.avatar}><NavIcon name="profile" color={colors.primary}/></View><Text style={styles.name}>{member.name}</Text><Text style={[styles.caption,{color:member.active?colors.primary:colors.danger}]}>{tt(member.active?'Active':'Deactivated')}</Text><NavIcon name={rtl?'back-left':'back-right'} size={18} color={colors.muted}/></LogicalRow><Text ltr style={styles.caption}>{member.email}</Text><Text style={styles.caption}>{tt(member.role)} · {tt(member.role==='admin'?'All workspaces':modules[member.module]?.label)}</Text>{String(member.id)===String(user.id)&&<Text style={styles.caption}>{tt('Your account')}</Text>}{member.must_change_password&&<Text style={styles.caption}>{tt('Password change required')}</Text>}<Text style={styles.caption}>{tt('Last recorded activity')}: {formatKabul(lang,member.last_activity_at)}</Text></Card></Pressable>):<EmptyState title={tt('No members match these filters.')}/>}<Pagination lang={lang} data={state.data} loading={state.loading} onPage={setPage}/></RouteResult></Page>
 {modal&&<AccountManagement key={modal.create?'new':modal.member.id} {...{lang,user,scope,call,connectionError}} member={modal.member} close={()=>setModal(null)} onChanged={changed}/>}</>;
}
const styles=StyleSheet.create({name:{fontSize:16,fontWeight:'700',color:colors.text,flex:1,minWidth:0},caption:{color:colors.muted,fontSize:13,marginTop:spacing.xs,lineHeight:20},chips:{gap:4,alignItems:'center'},reverse:{flexDirection:'row-reverse'},avatar:{width:38,height:38,borderRadius:radius.input,backgroundColor:'#e0efe6',alignItems:'center',justifyContent:'center'}});
