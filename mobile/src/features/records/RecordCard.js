import React from 'react';
import {Pressable,View,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {Spinner} from '../../../Loading';
import {tr,isRTL,localizedFieldValue,formatKabul} from '../../../localization';
import {colors,spacing,radius} from '../../theme/tokens';
import {StatusBadge} from '../../components/ui';
import {fieldLabel} from '../../domain/presentation';
import {cardFields,recordLayouts} from './model';
import NavIcon from '../../navigation/NavIcon';
function RecordCard({r,user,lang,opening,stale,connectionError,openRecord,recordDay}){
 const tt=k=>tr(lang,k),rtl=isRTL(lang),blocked=opening!==null||stale||!!connectionError;
 const fields=cardFields(r.module,r.payload),priority=r.payload?.priority;
 return <Pressable accessibilityRole="button" accessibilityLabel={tt('View')+' '+r.name+' · '+r.external_key+' · '+tt(r.status)} accessibilityState={{disabled:blocked,busy:opening===r.id}} disabled={blocked} onPress={()=>openRecord(r)} style={({pressed})=>[styles.card,pressed&&{opacity:.75}]}>
 <View style={[styles.row,rtl&&styles.reverse]}><View style={styles.icon}><NavIcon name={recordLayouts[r.module]?.icon||'records'} color={colors.primary} size={21}/></View><View style={styles.main}><Text style={styles.title} numberOfLines={2}>{r.name}</Text><Text ltr style={styles.key}>{r.external_key}</Text></View>{opening===r.id?<Spinner small/>:<NavIcon name={rtl?'back-left':'back-right'} color={colors.subtle} size={18}/>}</View>
 <View style={[styles.row,styles.tags,rtl&&styles.reverse]}><StatusBadge lang={lang} status={r.status} archived={!!r.archived_at}/>{priority==='High'&&<View style={styles.priority}><Text style={styles.priorityText}>{tt('High')} · {tt('Priority')}</Text></View>}</View>
 {fields.length>0&&<View style={styles.fields}>{fields.map(([k,v])=><View key={k} style={styles.field}><Text style={styles.label}>{tt(fieldLabel(r.module,k))}</Text><Text numberOfLines={k==='description'?2:1} style={styles.value}>{localizedFieldValue(lang,k,v)}</Text></View>)}</View>}
 <View style={[styles.row,styles.footer,rtl&&styles.reverse]}><Text style={styles.caption}>{tt(r.assigned_to!=null&&String(r.assigned_to)===String(user.id)?'Assigned to you':r.assigned_to!=null?'Assigned':'Unassigned')}</Text><Text style={[styles.caption,styles.main]}>{formatKabul(lang,r.updated_at)}</Text></View>
 </Pressable>
}
export default React.memo(RecordCard);
const styles=StyleSheet.create({card:{backgroundColor:colors.surface,borderWidth:1,borderColor:colors.border,borderRadius:radius.card,padding:spacing.card,gap:spacing.md},row:{flexDirection:'row',alignItems:'center',gap:spacing.sm},reverse:{flexDirection:'row-reverse'},main:{flex:1,minWidth:0},icon:{width:38,height:38,borderRadius:radius.input,alignItems:'center',justifyContent:'center',backgroundColor:'#e0efe6'},title:{fontSize:18,fontWeight:'800',color:colors.text},key:{fontSize:12,color:colors.muted,marginTop:3},tags:{flexWrap:'wrap'},priority:{backgroundColor:colors.dangerSurface,borderRadius:radius.sm,padding:spacing.xs},priorityText:{fontSize:12,fontWeight:'700',color:colors.danger},fields:{gap:spacing.sm},field:{gap:3},label:{fontSize:12,fontWeight:'600',color:colors.subtle},value:{fontSize:15,color:colors.text,lineHeight:20},footer:{borderTopWidth:1,borderColor:colors.border,paddingTop:spacing.sm,flexWrap:'wrap',justifyContent:'space-between'},caption:{fontSize:12,color:colors.muted}});
