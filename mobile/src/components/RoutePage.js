import React from 'react';
import {ScrollView,View,StyleSheet,RefreshControl,useWindowDimensions} from 'react-native';
import {Text} from '../../typography';
import {SkeletonGroup,Bone} from '../../Skeleton';
import {Reveal} from '../../Loading';
import {tr,localizedMessage,formatNumber} from '../../localization';
import {colors,spacing,pageMaxWidth,contentGutter,type,lineHeight} from '../theme/tokens';
import {styles as base} from '../theme/styles';
import {ActionButton,ErrorMessage,LogicalRow} from './ui';
export function Page({lang,title,description,children,loading=false,refresh}){
 const {width}=useWindowDimensions();
 return <ScrollView style={{flex:1}} contentContainerStyle={[styles.content,{paddingHorizontal:contentGutter(width)}]} keyboardShouldPersistTaps="handled" refreshControl={refresh?<RefreshControl refreshing={loading} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]}/>:undefined}><View><Text accessibilityRole="header" style={styles.title}>{title}</Text>{description&&<Text style={styles.copy}>{description}</Text>}</View>{children}</ScrollView>
}
export function RouteResult({lang,state,retry,children,count=4,skeleton}){
 return <>{state.error&&<><ErrorMessage message={localizedMessage(lang,state.error)}/><ActionButton variant="secondary" label={tr(lang,'Retry')} onPress={retry}/>{state.data&&<Text style={styles.copy}>{tr(lang,'Showing previously loaded data')}</Text>}</>}{state.loading&&!state.data?(skeleton||<SkeletonGroup lang={lang} label="Loading data" style={styles.stack}>{Array.from({length:count},(_,i)=><View key={i} style={base.card}><Bone width="67%" height={19}/><Bone width="44%" height={13} style={{marginTop:9}}/><Bone width="89%" height={14} style={{marginTop:12}}/></View>)}</SkeletonGroup>):state.data?<Reveal loading={state.loading} revision={state.data} style={styles.stack}>{children}</Reveal>:null}</>
}
export function Pagination({lang,data,loading,onPage}){if(!data||data.total<=data.pageSize)return null;return <LogicalRow lang={lang}><ActionButton variant="secondary" label={tr(lang,'Previous')} disabled={loading||data.page<=1} onPress={()=>onPage(data.page-1)}/><Text style={[styles.copy,{flexShrink:1,textAlign:'center'}]}>{tr(lang,'Page')} {formatNumber(lang,data.page)} · {formatNumber(lang,data.total)}</Text><ActionButton variant="secondary" label={tr(lang,'Next')} disabled={loading||data.page*data.pageSize>=data.total} onPress={()=>onPage(data.page+1)}/></LogicalRow>}
const styles=StyleSheet.create({content:{paddingHorizontal:spacing.screen,paddingTop:spacing.screenTop,paddingBottom:spacing.screenBottom,gap:spacing.lg,width:'100%',maxWidth:pageMaxWidth,alignSelf:'center'},title:{fontSize:type.title,lineHeight:lineHeight.heading,fontWeight:'800',color:colors.text},copy:{fontSize:type.small,lineHeight:lineHeight.body,color:colors.muted,marginTop:4},stack:{gap:spacing.lg}});
