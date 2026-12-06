import React,{useEffect,useRef,useState} from 'react';
import {View,StyleSheet} from 'react-native';
import {Text} from '../../../typography';
import {formatNumber,formatKabul,localizedMessage} from '../../../localization';
import {ActionButton,Card,ErrorMessage} from '../../components/ui';
import {colors,spacing} from '../../theme/tokens';
const words={
 Maintenance:['نگهداری و نظارت','ساتنه او څارنه'],
 'Database ready':['پایگاه داده آماده','ډیټابیس چمتو'],'Data integrity':['یکپارچگی داده‌ها','د معلوماتو بشپړتیا'],'Schema current':['نسخه فعلی پایگاه داده','د ډیټابیس اوسنۍ نسخه'],
 'Expired sessions':['نشست‌های منقضی شده','پای ته رسېدلې ناستې'],'Obsolete onboarding checks':['بررسی‌های آماده‌سازی قدیمی','زاړه چمتووالي چکونه'],'Unresolved feedback':['بازخوردهای حل نشده','نه حل شوي نظرونه'],
 'Push worker':['سرویس اعلان‌ها','د خبرتیاوو خدمت'],'Cycles':['دوره‌ها','دورې'],'Failed cycles':['دوره‌های ناموفق','ناکامې دورې'],'Send or worker errors':['خطاهای ارسال یا پردازش','د لېږلو یا پروسس تېروتنې'],'Receipt failures':['خطاهای رسید','د رسید تېروتنې'],'Invalid devices removed':['دستگاه‌های نامعتبر حذف شده','لرې شوي نامعتبر وسایل'],'Accepted tickets':['درخواست‌های پذیرفته شده','منل شوې غوښتنې'],'Last cycle finished':['پایان آخرین دوره','د وروستۍ دورې پای'],
 'Accepted tickets do not prove device delivery. Counters reset after server restart.':['پذیرش درخواست به معنای دریافت در گوشی نیست. شمارنده‌ها پس از راه‌اندازی مجدد صفر می‌شوند.','منل شوې غوښتنې د موبایل ترلاسه کول نه ثابتوي. شمېرې د سرور له بیا پیل سره صفر کېږي.'],
 'Data governance':['مدیریت و حفاظت داده‌ها','د معلوماتو اداره او ساتنه'],
 'Runtime privileges restricted':['صلاحیت‌های اجرایی محدود شده','اجرایي واکونه محدود شوي'],
 'Expired report contents':['محتوای گزارش‌های منقضی','د پای ته رسېدلو راپورونو منځپانګه'],
 'Old notification reads':['خوانده‌شده‌های قدیمی اعلان','زاړه لوستل شوي خبرتیاوې'],
 'Report retention days':['روزهای نگهداری گزارش','د راپور ساتنې ورځې'],
 'Administrator MFA enforced':['احراز هویت چندمرحله‌ای مدیر فعال است','د مدیر څو پړاویزه تصدیق فعال دی'],
 'Independent restore verified':['بازیابی مستقل تأیید شده','خپلواکه بیا رغونه تایید شوې'],
 'Governance checks unavailable':['بررسی‌های حفاظت داده در دسترس نیست','د معلوماتو ساتنې کتنې شتون نه لري'],
 'Read only. No automatic data cleanup.':['فقط خواندنی. پاک‌سازی خودکار انجام نمی‌شود.','یوازې لوستل. اتومات پاکول نه کېږي.'],
 'Refresh':['تازه‌سازی','تازه کول'],'Loading':['در حال بارگیری','بارېږي'],'Unavailable':['در دسترس نیست','شتون نه لري'],
 Yes:['بلی','هو'],No:['نخیر','نه'],Unknown:['نامشخص','نامعلوم'],Enabled:['فعال','فعال'],Disabled:['غیرفعال','غیرفعال']
};
export const maintenanceText=(lang,key)=>words[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??key;
export default function MaintenancePanel({lang,call,connectionError}){
 const [data,setData]=useState(null),[governance,setGovernance]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const live=useRef(false),lock=useRef(false),callRef=useRef(call);callRef.current=call;
 const tt=k=>maintenanceText(lang,k),yn=v=>tt(v===true?'Yes':v===false?'No':'Unknown'),n=v=>Number.isFinite(v)?formatNumber(lang,v):tt('Unknown');
 const load=async()=>{if(lock.current||connectionError||!live.current)return;lock.current=true;setBusy(true);setData(null);setGovernance(null);setError('');try{const d=await callRef.current('/admin/maintenance');if(live.current)setData(d);const g=await callRef.current('/admin/data-governance').catch(()=>null);if(live.current)setGovernance(g)}catch(e){if(live.current)setError(e.message||'Request failed')}finally{lock.current=false;if(live.current)setBusy(false)}};
 useEffect(()=>{live.current=true;load();return()=>{live.current=false}},[]);
 const metric=(key,value)=><View style={styles.item} key={key}><Text style={styles.label}>{tt(key)}</Text><Text style={styles.value}>{value}</Text></View>;
 return <View style={styles.stack}><Text style={styles.hint}>{tt('Read only. No automatic data cleanup.')}</Text><ActionButton label={tt('Refresh')} variant="secondary" lang={lang} busy={busy} disabled={!!connectionError} onPress={load}/>
 {error?<ErrorMessage message={localizedMessage(lang,error)}/>:null}
 {connectionError||!data?<Text style={styles.hint}>{tt(busy?'Loading':'Unavailable')}</Text>:<>
 <Card style={styles.stack}>{metric('Database ready',yn(data.databaseReady))}{metric('Data integrity',yn(data.integrityOk))}{metric('Schema current',yn(data.schemaCurrent))}{metric('Expired sessions',n(data.expiredSessions))}{metric('Obsolete onboarding checks',n(data.obsoleteOnboarding))}{metric('Unresolved feedback',n(data.unresolvedFeedback))}</Card>
 <Card style={styles.stack}><Text style={styles.title}>{tt('Data governance')}</Text>{governance?<>{metric('Runtime privileges restricted',yn(governance.runtimePrivileges?.restricted))}{metric('Report retention days',n(governance.retention.reportRetentionDays))}{metric('Expired report contents',n(governance.retention.expiredReportContent))}{metric('Old notification reads',n(governance.retention.oldNotificationReads))}{metric('Administrator MFA enforced',yn(governance.mfaEnforced))}{metric('Independent restore verified',yn(governance.restoreVerified))}</>:<Text style={styles.hint}>{tt('Governance checks unavailable')}</Text>}</Card>
 <Card style={styles.stack}><Text style={styles.title}>{tt('Push worker')} · {tt(data.push.enabled?'Enabled':'Disabled')}</Text>{metric('Cycles',n(data.push.cycles))}{metric('Failed cycles',n(data.push.failedCycles))}{metric('Send or worker errors',n(data.push.deviceFailures))}{metric('Receipt failures',n(data.push.receiptFailures))}{metric('Invalid devices removed',n(data.push.invalidDevices))}{metric('Accepted tickets',n(data.push.accepted))}{metric('Last cycle finished',data.push.lastFinishedAt?formatKabul(lang,new Date(data.push.lastFinishedAt).toISOString()):tt('Unknown'))}<Text style={styles.hint}>{tt('Accepted tickets do not prove device delivery. Counters reset after server restart.')}</Text></Card>
 </>}
 </View>
}
const styles=StyleSheet.create({stack:{gap:spacing.sm},title:{fontSize:16,fontWeight:'700',color:colors.text},hint:{fontSize:13,lineHeight:20,color:colors.muted},item:{gap:3,paddingVertical:spacing.xs,borderBottomWidth:1,borderColor:colors.border},label:{fontSize:13,color:colors.muted},value:{fontSize:16,fontWeight:'700',color:colors.text}});
