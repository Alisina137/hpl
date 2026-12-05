import React from 'react';
import {Alert,Modal,Pressable,SafeAreaView,ScrollView,StatusBar,View} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {Loading,Spinner,BusyLabel,Reveal} from '../../../Loading';
import {MetricSkeleton,RecordSkeleton} from '../../../Skeleton';
import {tr,isRTL,formatNumber,formatKabul,localizedFieldValue,localizedMessage} from '../../../localization';
import {styles} from '../../theme/styles';
import {colors} from '../../theme/tokens';
import {modules} from '../../domain/modules';
import {ActionButton,ChoiceChip,StatusBadge,Card,ErrorMessage,MetricCard,EmptyState,LogicalRow} from '../../components/ui';
export default function RecordCard({r,user,lang,opening,stale,connectionError,openRecord}){const tt=value=>tr(lang,value);
 return <Pressable accessibilityRole="button" accessibilityLabel={tt("View")+" "+r.name+" · "+r.external_key+" · "+tt(r.status)} accessibilityState={{disabled:opening!==null||stale||!!connectionError,busy:opening===r.id}} disabled={opening!==null||stale||!!connectionError} onPress={()=>openRecord(r)} style={styles.record}><View style={[styles.row,isRTL(lang)&&{flexDirection:'row-reverse'}]}><Text style={styles.recordTitle}>{r.name}</Text>{opening===r.id?<Spinner small/>:<Text style={styles.arrow}>↗</Text>}</View><Text ltr style={styles.recordKey}>{r.external_key}</Text><Text style={styles.recordDetails}>{Object.entries(r.payload).filter(([,v])=>v).slice(0,2).map(([k,v])=>localizedFieldValue(lang,k,v)).join(' · ')||tt('No extra details')}</Text><View style={[styles.row,isRTL(lang)&&{flexDirection:'row-reverse'}]}><StatusBadge lang={lang} status={r.status} archived={!!r.archived_at}/><Text style={styles.assignment}>{tt(String(r.assigned_to)===String(user.id)?'Assigned to you':r.assigned_to?'Assigned':'Unassigned')}</Text></View></Pressable>;
}
