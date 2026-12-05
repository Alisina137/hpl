import {SkeletonGroup,Bone} from '../../../Skeleton';
import {styles as base} from '../../theme/styles';
import React,{useState} from 'react';
import {View,Pressable,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {tr,formatNumber,isRTL} from '../../../localization';
import {modules} from '../../domain/modules';
import {colors,spacing,radius} from '../../theme/tokens';
import {useRemote} from '../../services/useRemote';
import {Page,RouteResult} from '../../components/RoutePage';
import {Card,MetricCard,ActionButton,LogicalRow} from '../../components/ui';
import NavIcon from '../../navigation/NavIcon';
export function WorkspaceCards({lang,data,openWorkspace}){const tt=value=>tr(lang,value);return <>{Object.entries(modules).map(([key,item])=><Pressable key={key} accessibilityRole="button" accessibilityLabel={tt(item.label)} onPress={()=>openWorkspace(key)} style={styles.card}><LogicalRow lang={lang}><View style={styles.icon}><NavIcon name="workspaces" color={colors.primary}/></View><View style={{flex:1,minWidth:0}}><Text style={styles.name}>{tt(item.label)}</Text><Text style={styles.caption}>{data?tt('Records')+': '+formatNumber(lang,data[key]?.total):tt('Open workspace')}</Text></View><Text style={styles.caption}>{isRTL(lang)?'‹':'›'}</Text></LogicalRow></Pressable>)}</>}
export function WorkspaceDirectory({lang,openWorkspace}){return <Page lang={lang} title={tr(lang,'Workspaces')} description={tr(lang,'Open a workspace to review records, status and assignments.')}><WorkspaceCards lang={lang} openWorkspace={openWorkspace}/></Page>}
export default function RoleHome({lang,user,workspace,call,switchTab,openWorkspace,revision=0}){
 const [refresh,setRefresh]=useState(0),tt=value=>tr(lang,value),num=value=>formatNumber(lang,value),admin=user.role==='admin',employee=user.role==='employee';
 const state=useRemote(admin?'/overview':'/'+workspace+'/summary',call,revision+':'+refresh),retry=()=>setRefresh(v=>v+1),data=state.data;
 return <Page lang={lang} title={tt(admin?'Organization overview':employee?'My work overview':'Department overview')} description={admin?tt('One operational picture across all five departments.'):user.name+' · '+tt(modules[workspace]?.label)} loading={state.loading} refresh={retry}>
 <RouteResult lang={lang} state={state} retry={retry} skeleton={<SkeletonGroup lang={lang} label="Loading workspace metrics" style={{gap:spacing.md}}><View style={base.metrics}>{[0,1].map(i=><View key={i} style={base.metric}><Bone width="78%" height={14}/><Bone width="45%" height={28} style={{marginTop:8}}/></View>)}</View>{Array.from({length:admin?5:1},(_,i)=><View key={i} style={styles.card}><View style={{flexDirection:'row',gap:12,alignItems:'center'}}>{admin&&<Bone width={42} height={42}/>}<View style={{flex:1,gap:8}}><Bone width="70%" height={18}/><Bone width="48%" height={14}/>{!admin&&<Bone height={48}/>}</View></View></View>)}</SkeletonGroup>}>
 {data&&(admin?<><LogicalRow lang={lang}><MetricCard label={tt('Workspaces')} value={num(Object.keys(modules).length)}/><MetricCard label={tt('Total records')} value={num(Object.keys(modules).reduce((sum,key)=>sum+Number(data[key]?.total||0),0))}/></LogicalRow><WorkspaceCards lang={lang} data={data} openWorkspace={openWorkspace}/></>:<><LogicalRow lang={lang}><MetricCard label={tt('Total records')} value={num(data.total)}/><MetricCard label={tt(employee?'My assignments':'Unassigned')} value={num(employee?data.myAssignments:data.unassigned)}/></LogicalRow><Card><Text style={styles.name}>{tt(employee?'My work':'Records')}</Text><Text style={styles.caption}>{tt(employee?'Review your assigned work.':'Review records in your department.')}</Text><ActionButton label={tt(employee?'My work':'Records')} onPress={()=>switchTab(employee?'mine':'records')}/></Card></>)}
 </RouteResult>
 {!admin&&!employee&&<><ActionButton variant="secondary" label={tt('Team')} onPress={()=>switchTab('team')}/><ActionButton variant="secondary" label={tt('Activity')} onPress={()=>switchTab('activity')}/></>}
 </Page>;
}
const styles=StyleSheet.create({card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.card,padding:spacing.screen},icon:{width:42,height:42,borderRadius:radius.input,backgroundColor:'#eaf4ed',justifyContent:'center',alignItems:'center'},name:{fontSize:16,fontWeight:'700',color:colors.text},caption:{fontSize:13,color:colors.muted,marginTop:5}});
