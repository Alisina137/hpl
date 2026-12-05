import React,{useState} from 'react';
import {View,Pressable,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {tr,auditAction,auditValue,formatKabul,formatNumber,isRTL} from '../../../localization';
import {Card,LogicalRow} from '../../components/ui';
import {colors,spacing,radius} from '../../theme/tokens';
import {modules} from '../../domain/modules';
import NavIcon from '../../navigation/NavIcon';
import {auditText,eventKinds,eventMetadata} from './model';
const icons={record:'records',status:'activity',assignment:'team',archive:'workspaces',import:'work',export:'work',account:'profile',other:'activity'};
export default function AuditEventCard({lang,event,expandedInitially=false,showWorkspace=false}){
 const [expanded,setExpanded]=useState(expandedInitially),tt=k=>auditText(lang,k,tr),kind=tt(eventKinds.find(([key])=>key===event.kind)?.[1]||'Other events');
 return <Card style={styles.card}><Pressable accessibilityRole="button" accessibilityState={{expanded}} accessibilityLabel={tt('Event details')+' '+auditAction(lang,event.action)} onPress={()=>setExpanded(v=>!v)} style={styles.hit}><LogicalRow lang={lang}><View style={styles.icon}><NavIcon name={icons[event.kind]||'activity'} color={colors.primary}/></View><View style={styles.flex}><Text style={styles.kind}>{kind}</Text><Text style={styles.title}>{auditAction(lang,event.action)}</Text></View><View style={{transform:[{rotate:expanded?'90deg':isRTL(lang)?'180deg':'0deg'}]}}><NavIcon name="back-right" size={18} color={colors.muted}/></View></LogicalRow><Text style={styles.caption}>{tt(event.actor||'Staff member')}{event.actor_role?' · '+tt(event.actor_role):''}</Text><Text style={styles.caption}>{formatKabul(lang,event.created_at)} · {tt('Kabul')}</Text>{event.external_key&&<Text ltr style={styles.caption}>{event.external_key}</Text>}{showWorkspace&&<Text style={styles.caption}>{tt(event.module==='accounts'?'Administrators':modules[event.module]?.label||event.module)}</Text>}</Pressable>
 {expanded&&<View style={styles.details}><Text style={styles.caption}>{tt('Event ID')}: {formatNumber(lang,event.id)}{event.record_id!=null?' · '+tt('Record ID')+': '+formatNumber(lang,event.record_id):''}</Text>{event.actor_id!=null&&<Text style={styles.caption}>{tt(event.actor_snapshot?'Historical actor name':'Current actor name (historical snapshot unavailable)')}</Text>}{event.legacy?<Text style={styles.caption}>{tt('Older event — change details unavailable')}</Text>:!event.changes?.length?<Text style={styles.caption}>{tt('No recorded field changes.')}</Text>:null}
 {(event.changes||[]).map((c,i)=><View key={i} style={styles.diff}><Text style={styles.label}>{tt(c.field)}</Text>{c.private?<Text style={styles.caption}>{tt('Changed — values withheld')}</Text>:<><Text style={styles.caption}>{tt('Before')}: {auditValue(lang,c.before)}</Text><Text style={styles.label}>{tt('After')}: {auditValue(lang,c.after)}</Text></>}</View>)}
 {eventMetadata(event).map(([label,value])=><Text key={label} style={styles.caption}>{tt(label)}: {auditValue(lang,value)}</Text>)}</View>}
 </Card>
}
const styles=StyleSheet.create({card:{gap:spacing.sm},hit:{minHeight:48,gap:4},flex:{flex:1,minWidth:0},icon:{width:36,height:36,borderRadius:radius.input,backgroundColor:'#e0efe6',alignItems:'center',justifyContent:'center'},kind:{fontSize:12,fontWeight:'600',color:colors.primary},title:{fontSize:17,fontWeight:'700',color:colors.text},caption:{fontSize:13,lineHeight:19,color:colors.muted},details:{borderTopWidth:1,borderColor:colors.border,paddingTop:spacing.sm,gap:spacing.sm},diff:{backgroundColor:colors.surfaceSoft,borderRadius:radius.input,padding:spacing.sm,gap:3},label:{fontSize:14,fontWeight:'600',color:colors.text}});
