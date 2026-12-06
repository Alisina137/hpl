import React,{useEffect,useRef,useState} from 'react';
import {View,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {localizedMessage} from '../../../localization';
import {ActionButton,Card,ErrorMessage} from '../../components/ui';
import {colors,spacing} from '../../theme/tokens';
const dictionary={
 'Release readiness':['آمادگی انتشار','د خپرېدو چمتووالی'],
 'Production release is not approved by this screen.':['این صفحه انتشار نهایی را تأیید نمی‌کند.','دا پرده وروستی خپرول نه تاییدوي.'],
 'Review environment':['محیط بررسی','د بیاکتنې چاپېریال'],'Production environment':['محیط اصلی','اصلي چاپېریال'],
 'Technical checks':['بررسی‌های فنی','تخنیکي کتنې'],'Manual evidence required':['شواهد دستی لازم است','لاسي شواهد اړین دي'],
 pass:['تأیید','بریالی'],blocked:['آماده نیست','چمتو نه دی'],unknown:['نامشخص','نامعلوم'],
 administrator_mfa:['احراز هویت چندمرحله‌ای مدیر','د مدیر څو پړاویزه تصدیق'],
 production_mode:['حالت اصلی سرور','د سرور اصلي حالت'],production_target:['محیط انتشار اصلی','اصلي خپرنیز چاپېریال'],push_configuration:['تنظیم اعلان‌ها','د خبرتیاوو تنظیم'],
 schema_current:['نسخه پایگاه داده','د ډیټابیس نسخه'],runtime_role_flags:['صلاحیت نقش پایگاه داده','د ډیټابیس رول واکونه'],referential_integrity:['یکپارچگی داده‌ها','د معلوماتو بشپړتیا'],
 organization_configured:['تنظیم سازمان','د ادارې تنظیم'],admin_onboarding:['آماده‌سازی مدیر اصلی','د عمومي مدیر چمتووالی'],department_onboarding:['آماده‌سازی بخش‌ها','د څانګو چمتووالی'],pilot_closed:['پایان آزمایش','د ازمایښت پای'],feedback_reviewed:['بررسی بازخوردها','د نظرونو کتنه'],
 device_acceptance:['آزمایش واقعی گوشی','د موبایل عملي ازموینه'],push_delivery:['دریافت اعلان','د خبرتیا ترلاسه کول'],pilot_signoff:['تأیید آزمایش','د ازمایښت تایید'],restore_drill:['تمرین بازیابی','د بیا رغونې تمرین'],backup_offsite:['نسخه پشتیبان مستقل','خپلواک بیک‌اپ'],least_privilege_review:['بررسی کمترین صلاحیت','د لږ تر لږه واک کتنه'],malware_and_retention:['محافظت فایل و نگهداری','د فایل ساتنه او زېرمه'],monitoring_and_incidents:['نظارت و حوادث','څارنه او پېښې'],distribution_review:['بررسی توزیع','د وېش کتنه'],training_handover:['آموزش و تحویل','روزنه او سپارل'],
 'Refresh':['تازه‌سازی','تازه کول'],'Loading':['در حال بارگیری','بارېږي'],'No current verification':['بررسی تازه موجود نیست','اوسنۍ کتنه نشته']
};
export const releaseText=(lang,key)=>dictionary[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??key.replaceAll('_',' ');
export default function ReleaseReadiness({lang,call,connectionError}){
 const [data,setData]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const live=useRef(false),lock=useRef(false),callRef=useRef(call);callRef.current=call;
 const tt=k=>releaseText(lang,k);
 const load=async()=>{if(lock.current||connectionError||!live.current)return;lock.current=true;setBusy(true);setData(null);setError('');try{const result=await callRef.current('/admin/release-readiness');if(live.current)setData(result)}catch(e){if(live.current)setError(e.message||'Request failed')}finally{lock.current=false;if(live.current)setBusy(false)}};
 useEffect(()=>{live.current=true;load();return()=>{live.current=false}},[]);
 return <View style={styles.stack}><Text style={styles.hint}>{tt('Production release is not approved by this screen.')}</Text>
 <ActionButton label={tt('Refresh')} lang={lang} variant="secondary" busy={busy} disabled={!!connectionError} onPress={load}/>
 {error?<ErrorMessage message={localizedMessage(lang,error)}/>:null}
 {connectionError||!data?<Text style={styles.hint}>{tt(busy?'Loading':'No current verification')}</Text>:<>
 <Card style={styles.stack}><Text style={styles.title}>{tt(data.environment==='production'?'Production environment':'Review environment')}</Text><Text selectable ltr style={styles.hint}>{data.revision}</Text></Card>
 <Card style={styles.stack}><Text style={styles.title}>{tt('Technical checks')}</Text>{data.checks.map(c=><View key={c.key} style={styles.item}><Text style={styles.label}>{tt(c.key)}</Text><Text style={[styles.status,{color:c.status==='pass'?colors.primary:colors.danger}]}>{tt(c.status)}</Text></View>)}</Card>
 <Card style={styles.stack}><Text style={styles.title}>{tt('Manual evidence required')}</Text>{data.manualGates.map(k=><Text key={k} style={styles.hint}>○ {tt(k)}</Text>)}</Card>
 </>}
 </View>
}
const styles=StyleSheet.create({stack:{gap:spacing.sm},title:{fontSize:17,fontWeight:'700',color:colors.text},hint:{fontSize:13,lineHeight:20,color:colors.muted},item:{gap:3,paddingVertical:spacing.xs,borderBottomWidth:1,borderColor:colors.border},label:{fontSize:14,fontWeight:'600',color:colors.text},status:{fontSize:13,fontWeight:'700'}});
