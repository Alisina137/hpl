import React,{useEffect,useRef,useState} from 'react';
import {FlatList,Pressable,ScrollView,View,StyleSheet,RefreshControl} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {RecordSkeleton} from '../../../Skeleton';
import {tr,isRTL,formatNumber,formatKabul,localizedMessage} from '../../../localization';
import {styles as base} from '../../theme/styles';
import {colors,spacing,radius,pageMaxWidth} from '../../theme/tokens';
import {modules} from '../../domain/modules';
import {ActionButton,ChoiceChip,ErrorMessage,EmptyState,Card} from '../../components/ui';
import RecordCard from './RecordCard';
import {metricLabels} from '../dashboard/metrics';
import WorkspaceMetrics from '../dashboard/WorkspaceMetrics';
import {recordLayouts,recordSorts,defaultRecordOptions,assignmentChoices,effectiveAssignment,recordText} from './model';
import NavIcon from '../../navigation/NavIcon';
import {canManageRecords,managementText} from './management';
import {scheduleFields,workflowText} from './calendar-model';
import RecordCalendar from './RecordCalendar';
import TransferScreen from '../transfers/TransferScreen';
import ScanScreen from '../attachments/ScanScreen';
import {attachmentText} from '../attachments/model';
import {transferText} from '../transfers/model';
const Separator=()=> <View style={{height:spacing.md}}/>;
export default function RecordsScreen({lang,user,workspace,switchWorkspace,loading,summary,search,setSearch,searchTerm,setSearchTerm,page,setPage,refresh,filter,setFilter,metric,setMetric,tab,error,stale,lastLoaded,records,opening,connectionError,openRecord,total,recordOptions,setRecordOptions,openManagement,call,routeRevision,downloadCsv,onTransferChanged}){
 const tt=k=>workflowText(lang,k,(l,key)=>managementText(l,key,(ll,kk)=>recordText(ll,kk,tr))),rtl=isRTL(lang),layout=recordLayouts[workspace],config=layout?.filter;
 const list=useRef(null);
 const [transfer,setTransfer]=useState(false),[scan,setScan]=useState(false);
 const [calendarOpen,setCalendarOpen]=useState(false),[calendarRevision,setCalendarRevision]=useState(0);
 const refreshAll=()=>{setCalendarRevision(v=>v+1);refresh()};
 const [expanded,setExpanded]=useState(false),[draft,setDraft]=useState(recordOptions.fieldValue);
 useEffect(()=>{setDraft(recordOptions.fieldValue)},[workspace,tab,recordOptions.fieldValue]);
 useEffect(()=>{list.current?.scrollToOffset({offset:0,animated:false})},[page,workspace,tab]);
 const assignment=effectiveAssignment(user.role,tab,metric||recordOptions.date,recordOptions.assignment),choices=assignmentChoices(user.role,tab,metric||recordOptions.date);
 const change=patch=>{setRecordOptions(prev=>({...prev,...patch}));setPage(1)};
 const clear=()=>{setFilter('');setMetric('');setSearch('');setSearchTerm('');setDraft('');setRecordOptions(defaultRecordOptions);setPage(1)};
 const canManage=canManageRecords(user,workspace);
 const active=Number(!!recordOptions.assigneeId)+Number(!!recordOptions.date)+Number(recordOptions.archive!=='active')+Number(!!filter)+Number(!!metric)+Number(!!searchTerm)+Number(!!recordOptions.fieldValue)+Number(recordOptions.sort!=='recent')+Number(choices.length>1&&assignment!=='all');
 const chip=(key,label,selected,onPress)=><ChoiceChip key={key} label={tt(label)} selected={selected} onPress={onPress}/>;
 const selectDay=date=>{setMetric('');setFilter('');setSearch('');setSearchTerm('');setDraft('');setRecordOptions({...defaultRecordOptions,date});setPage(1)};
 const workflow=(value)=>{setMetric('');setFilter(value);setRecordOptions(o=>({...o,archive:'active',date:''}));setPage(1)};
 const queue=key=>{setMetric(key);setFilter('');setSearch('');setSearchTerm('');setRecordOptions(defaultRecordOptions);setPage(1)};
 const header=<View style={styles.header}>
 <View style={[styles.titleRow,rtl&&styles.reverse]}><View style={styles.icon}><NavIcon name={layout?.icon||'records'} color={colors.primary}/></View><View style={styles.flex}><Text style={base.kicker}>{tt('YOUR WORKSPACE')}</Text><Text accessibilityRole="header" style={styles.title}>{tt(modules[workspace]?.label)}</Text></View></View>
 {user.role==='admin'&&<ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips,rtl&&styles.reverse]}>{Object.entries(modules).map(([k,v])=>chip(k,v.label,k===workspace,()=>switchWorkspace(k)))}</ScrollView>}
 <Card style={styles.filters}><Text accessibilityRole="header" style={styles.label}>{tt('Workflow')}</Text><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.chips,rtl&&styles.reverse]}>{['',...(modules[workspace]?.statuses||[])].map(v=>chip('stage'+v,v||'All stages',filter===v,()=>workflow(v)))}</ScrollView><View style={[styles.chips,rtl&&styles.reverse]}>{[['outstanding','Outstanding'],['attention','Needs attention'],['finished','Finished records'],...(Object.hasOwn(scheduleFields,workspace)?[['dueToday','Due today'],['overdue','Overdue'],['upcoming','Upcoming work']]:[])].map(([k,label])=>chip(k,label,metric===k,()=>queue(k)))}</View>{Object.hasOwn(scheduleFields,workspace)&&<ActionButton icon="calendar" lang={lang} label={tt('Calendar')} variant="secondary" onPress={()=>setCalendarOpen(v=>!v)}/>}</Card>
 {calendarOpen&&Object.hasOwn(scheduleFields,workspace)&&<RecordCalendar key={workspace} {...{lang,user,call}} module={workspace} selected={recordOptions.date} onSelect={selectDay} revision={routeRevision+':'+calendarRevision}/>}
 {recordOptions.date&&<ChoiceChip selected label={tt('Scheduled on')+': '+formatKabul(lang,recordOptions.date,false)+' ×'} onPress={()=>selectDay('')}/>}
 <ActionButton icon="scan" lang={lang} label={attachmentText(lang,'Scan record label',tr)} variant="secondary" disabled={!!connectionError||opening!==null} onPress={()=>setScan(true)}/>
 {canManage&&<><ActionButton icon="plus" lang={lang} label={tt('Create record')} disabled={!!connectionError||stale||opening!==null} onPress={()=>openManagement('create')}/><ActionButton icon="transfer" lang={lang} label={transferText(lang,'CSV transfers',tr)} variant="secondary" disabled={!!connectionError||opening!==null} onPress={()=>setTransfer(true)}/></>}
 {!metric&&!recordOptions.assigneeId&&recordOptions.archive==='active'&&(summary||loading)&&<WorkspaceMetrics lang={lang} loading={loading} summary={summary}/>}
 <View style={[styles.searchRow,rtl&&styles.reverse]}><TextInput accessibilityLabel={tt('Search records')} style={[base.search,styles.flex]} placeholder={tt('Search name, ID or details')} maxLength={100} value={search} onChangeText={setSearch} onSubmitEditing={()=>{setSearchTerm(search);setPage(1);if(page===1&&searchTerm===search)refresh(workspace,search,1)}} returnKeyType="search"/><Pressable accessibilityRole="button" accessibilityLabel={tt('Filters')} accessibilityState={{expanded}} onPress={()=>setExpanded(v=>!v)} style={[styles.filterButton,expanded&&styles.filterActive]}><Text style={styles.filterText}>{tt('Filters')}{active?' · '+formatNumber(lang,active):''}</Text></Pressable></View>
 
 {recordOptions.assigneeId&&<View style={[styles.chips,rtl&&styles.reverse]}><ChoiceChip selected label={tt('Employee filter')+': '+(recordOptions.assigneeName||recordOptions.assigneeId)+' ×'} onPress={()=>change({assigneeId:'',assigneeName:'',assignment:'all'})}/></View>}
 {metric&&<View style={[styles.chips,rtl&&styles.reverse]}><ChoiceChip label={tt(metricLabels[metric]||'All records')+' ×'} selected onPress={()=>{setMetric('');setPage(1)}}/><Text style={styles.caption}>{tt('Dashboard filter')}</Text></View>}
 {expanded&&<Card style={styles.filters}>
 <Text style={styles.label}>{tt('Sort by')}</Text><View style={[styles.chips,rtl&&styles.reverse]}>{recordSorts.map(([k,label])=>chip(k,label,recordOptions.sort===k,()=>change({sort:k})))}</View>
 {canManage&&!metric&&!recordOptions.date&&<><Text style={styles.label}>{tt('Record visibility')}</Text><View style={[styles.chips,rtl&&styles.reverse]}>{[['active','Active records'],['archived','Archived records'],['all','All records including archived']].map(([k,label])=>chip(k,label,recordOptions.archive===k,()=>change({archive:k})))}</View></>}
 <Text style={styles.label}>{tt('Assignment')}</Text><View style={[styles.chips,rtl&&styles.reverse]}>{choices.map(([k,label])=>chip(k,label,assignment===k,()=>change({assignment:k,assigneeId:'',assigneeName:''})))}</View>
 {config&&<><Text style={styles.label}>{tt(config.label)}</Text>{config.options?<View style={[styles.chips,rtl&&styles.reverse]}>{['',...config.options].map(v=>chip(v||'any',v||'Any value',recordOptions.fieldValue===v,()=>change({fieldValue:v})))}</View>:<><TextInput accessibilityLabel={tt(config.label)} style={base.search} value={draft} maxLength={100} placeholder={tt('Filter value')} onChangeText={setDraft} onSubmitEditing={()=>change({fieldValue:draft.trim()})} returnKeyType="search"/><ActionButton label={tt('Apply filters')} variant="secondary" disabled={draft.trim()===recordOptions.fieldValue} onPress={()=>change({fieldValue:draft.trim()})}/></>}</>}
 <ActionButton label={tt('Clear filters')} variant="secondary" onPress={clear}/>
 </Card>}
 <View style={[styles.titleRow,rtl&&styles.reverse]}><Text style={[styles.title,styles.flex]}>{tt(tab==='mine'?'My work':'Records')}</Text><Text style={styles.caption}>{loading?'…':formatNumber(lang,total)}</Text>{active>0&&<Pressable accessibilityRole="button" onPress={clear} style={base.touch}><Text style={styles.link}>{tt('Clear filters')}</Text></Pressable>}<Pressable accessibilityRole="button" accessibilityLabel={tt('Refresh')} disabled={loading} onPress={refreshAll} style={base.touch}><NavIcon name="refresh" color={colors.primary} size={20}/></Pressable></View>
 {error?<ErrorMessage message={localizedMessage(lang,error)}/>:null}{stale&&lastLoaded?<Text style={styles.caption}>{tt('Showing previously loaded data')} · {tt('Last refreshed')}: {formatKabul(lang,new Date(lastLoaded))}</Text>:null}
 </View>;
 const empty=loading?<RecordSkeleton lang={lang} styles={base} rows={3}/>:error?<ActionButton label={tt('Retry')} onPress={()=>refresh()} variant="secondary"/>:<View style={styles.empty}><EmptyState title={tt(recordOptions.date?'No results for these filters':active?'No results for these filters':tab==='mine'?'No matching assigned work.':'No matching records.')}/>{active>0&&<ActionButton label={tt('Clear filters')} onPress={clear} variant="secondary"/>}</View>;
 const footer=total>20?<View style={styles.footer}><View style={[styles.titleRow,rtl&&styles.reverse]}><ActionButton label={tt('Previous')} variant="secondary" disabled={page<=1||loading} onPress={()=>setPage(p=>p-1)}/><Text style={[styles.caption,styles.flex,{textAlign:'center'}]}>{tt('Page')} {formatNumber(lang,page)} / {formatNumber(lang,Math.max(1,Math.ceil(total/20)))}</Text><ActionButton label={tt('Next')} variant="secondary" disabled={page*20>=total||page>=1000||loading} onPress={()=>setPage(p=>p+1)}/></View><Text style={base.foot}>{tt('Access is checked by the server for every request.')}</Text></View>:null;
 return <><FlatList ref={list} style={styles.flex} contentContainerStyle={styles.content} data={records} keyExtractor={r=>String(r.id)} renderItem={({item})=><RecordCard r={item} {...{user,lang,opening,stale,connectionError,openRecord}}/>} ListHeaderComponent={header} ListEmptyComponent={empty} ListFooterComponent={footer} ItemSeparatorComponent={Separator} initialNumToRender={6} maxToRenderPerBatch={6} windowSize={5} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" refreshControl={<RefreshControl refreshing={loading&&records.length>0} onRefresh={refreshAll} colors={[colors.primary]} tintColor={colors.primary}/>}/>{transfer&&canManage&&<TransferScreen key={workspace} lang={lang} module={workspace} call={call} downloadCsv={downloadCsv} close={()=>setTransfer(false)} onChanged={onTransferChanged} connectionError={connectionError}/>}{scan&&<ScanScreen key={workspace} {...{lang,call}} openRecord={r=>openRecord(r,true)} module={workspace} close={()=>setScan(false)}/>}</>;
}
const styles=StyleSheet.create({flex:{flex:1,minWidth:0},content:{width:'100%',maxWidth:pageMaxWidth,alignSelf:'center',paddingHorizontal:spacing.screen,paddingTop:spacing.screenTop,paddingBottom:spacing.screenBottom},header:{gap:spacing.md,marginBottom:spacing.md},titleRow:{flexDirection:'row',alignItems:'center',gap:spacing.sm},reverse:{flexDirection:'row-reverse'},title:{fontSize:23,fontWeight:'800',color:colors.text},icon:{width:44,height:44,borderRadius:radius.input,backgroundColor:'#e0efe6',alignItems:'center',justifyContent:'center'},searchRow:{flexDirection:'row',gap:spacing.sm,alignItems:'center'},filterButton:{minHeight:48,borderRadius:radius.input,borderWidth:1,borderColor:colors.border,paddingHorizontal:spacing.md,justifyContent:'center',backgroundColor:colors.surface},filterActive:{backgroundColor:'#e0efe6',borderColor:colors.primary},filterText:{fontSize:14,fontWeight:'700',color:colors.primary},chips:{flexDirection:'row',flexWrap:'wrap',gap:4,alignItems:'center'},filters:{gap:spacing.md},label:{fontSize:14,fontWeight:'700',color:colors.text},caption:{fontSize:12,color:colors.muted},link:{fontSize:14,fontWeight:'700',color:colors.primary},empty:{gap:spacing.sm},footer:{paddingTop:spacing.md}});
