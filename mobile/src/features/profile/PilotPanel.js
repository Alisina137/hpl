import React,{useEffect,useRef,useState} from 'react';
import {organizationDirty,refreshDraft} from './pilot-draft';
import {View,StyleSheet} from 'react-native';
import {Text,TextInput} from '../../../typography';
import {tr,localizedMessage,formatNumber} from '../../../localization';
import {ActionButton,Card,ChoiceChip,ErrorMessage} from '../../components/ui';
import {colors,spacing,radius} from '../../theme/tokens';
import {modules} from '../../domain/modules';
const words={
 'Organization and pilot':['سازمان و دوره آزمایشی','اداره او ازمایښتي پړاو'],
 'Organization name':['نام سازمان','د ادارې نوم'],'Pilot departments':['بخش‌های آزمایشی','ازمایښتي څانګې'],
 planning:['برنامه‌ریزی','پلان جوړونه'],pilot:['آزمایشی','ازمایښت'],review:['بازبینی','بیاکتنه'],closed:['پایان یافته','بشپړ شوی'],
 'Onboarding checklist':['فهرست آماده‌سازی','د چمتووالي لړلیک'],'Confirm each step only after completing it.':['هر مرحله را فقط پس از انجام آن تأیید کنید.','هر ګام یوازې تر بشپړولو وروسته تایید کړئ.'],
 organization:['تنظیم سازمان','د ادارې تنظیم'],account_security:['بررسی امنیت حساب','د حساب امنیت کتنه'],manager_training:['آموزش مدیران','د مدیرانو روزنه'],backup_review:['بررسی نسخه پشتیبان','د بیک‌اپ کتنه'],pilot_plan:['برنامه آزمایش','ازمایښتي پلان'],
 department_review:['بررسی بخش','د څانګې کتنه'],employee_handover:['تحویل حساب کارکنان','کارکوونکو ته حساب سپارل'],record_workflow:['تمرین روند کار','د کار بهیر تمرین'],pilot_review:['بررسی آزمایش','د ازمایښت کتنه'],workspace_review:['بررسی محیط کاری','د کاري ساحې کتنه'],task_workflow:['تمرین وظایف','د دندو تمرین'],file_privacy:['حریم خصوصی فایل‌ها','د فایلونو محرمیت'],feedback_review:['آشنایی با بازخورد','د نظر ورکولو پېژندنه'],
 'Managers ready':['مدیران آماده','چمتو مدیران'],'Employees ready':['کارکنان آماده','چمتو کارکوونکي'],'Pending passwords':['رمزهای موقت','لنډمهاله پټنومونه'],'Active records':['سوابق فعال','فعال ریکارډونه'],
 'Save organization':['ذخیره سازمان','اداره خوندي کړئ'],'Pilot stage':['مرحله آزمایش','ازمایښتي پړاو'],'Pilot feedback':['بازخورد آزمایشی','ازمایښتي نظر'],
 'Do not include passwords or confidential personal information.':['رمز عبور یا اطلاعات شخصی محرمانه را وارد نکنید.','پټنوم یا محرم شخصي معلومات مه لیکئ.'],
 'Describe an issue or suggestion':['مشکل یا پیشنهاد را شرح دهید','ستونزه یا وړاندیز ولیکئ'],'Submit feedback':['ارسال بازخورد','نظر واستوئ'],'Feedback submitted.':['بازخورد ارسال شد.','نظر واستول شو.'],
 bug:['خطا','تېروتنه'],usability:['سهولت استفاده','د کارونې اسانتیا'],workflow:['روند کار','د کار بهیر'],training:['آموزش','روزنه'],other:['سایر','نور'],
 open:['باز','پرانیستی'],reviewing:['در حال بررسی','د کتنې په حال کې'],resolved:['حل شده','حل شوی'],
 'My feedback':['بازخورد من','زما نظرونه'],'Review feedback':['بررسی بازخورد','نظرونه وڅېړئ'],'No feedback yet.':['هنوز بازخوردی نیست.','تر اوسه نظر نشته.'],
 'Previous':['قبلی','مخکینی'],'Next':['بعدی','راتلونکی'],'Refresh':['تازه‌سازی','تازه کول'],'Saved.':['ذخیره شد.','خوندي شو.'],'Loading':['در حال بارگیری','بارېږي'],
 'Unsaved organization changes':['تغییرات ذخیره‌نشده سازمان','د ادارې ناخوندي بدلونونه'],
 'Discard draft and reload':['لغو تغییرات و بارگیری مجدد','مسوده پرېږدئ او بیا یې پورته کړئ'],
 'Settings changed on server. Reload before saving.':['تنظیمات در سرور تغییر کرده است. پیش از ذخیره دوباره بارگیری کنید.','تنظیمات په سرور کې بدل شوي. له خوندي کولو مخکې بیا پورته کړئ.'],
 'Organization setup requires database migration 011':['تنظیم سازمان به مهاجرت پایگاه داده ۰۱۱ نیاز دارد','د ادارې تنظیم د ډیټابیس ۰۱۱ مهاجرت ته اړتیا لري']
};
export const pilotText=(lang,key)=>words[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??tr(lang,key);
const stages={planning:['planning','pilot'],pilot:['pilot','review'],review:['review','pilot','closed'],closed:['closed','planning']};
const transitions={open:['reviewing','resolved'],reviewing:['open','resolved'],resolved:['open']};
export default function PilotPanel({lang,user,call,connectionError}){
 const tt=k=>pilotText(lang,k),admin=user.role==='admin';
 const [state,setState]=useState(null),[name,setName]=useState(''),[departments,setDepartments]=useState([]),[stage,setStage]=useState('planning'),[feedback,setFeedback]=useState(null),[page,setPage]=useState(1),[category,setCategory]=useState('workflow'),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[conflict,setConflict]=useState(false);
 const live=useRef(true),lock=useRef(false),callRef=useRef(call);callRef.current=call;
 const draft={name,departments,stage},dirty=organizationDirty(draft,state?.config);
 const apply=(d,force=false)=>{const next=force?{draft:d.config,conflict:false}:refreshDraft(draft,state?.config,d.config);setState(d);setName(next.draft.name);setDepartments(next.draft.departments);setStage(next.draft.stage);setConflict(v=>force?false:v||next.conflict)};
 const load=async(p=1,force=false)=>{const [a,b]=await Promise.all([callRef.current('/organization'),callRef.current('/pilot/feedback?page='+p)]);if(live.current){apply(a,force);setFeedback(b);setPage(b.page)}};
 const run=async(work)=>{if(lock.current||connectionError||!live.current)return;lock.current=true;setBusy(true);setError('');setNotice('');try{await work()}catch(e){if(live.current)setError(e.message||'Request failed')}finally{lock.current=false;if(live.current)setBusy(false)}};
 useEffect(()=>{live.current=true;run(()=>load());return()=>{live.current=false}},[]);
 const disabled=busy||!!connectionError;
 const changeCheck=key=>run(async()=>{const data=await callRef.current('/me/onboarding','PATCH',{key,completed:!state.onboarding.completed.includes(key)});if(live.current)apply(data)});
 const save=()=>run(async()=>{const data=await callRef.current('/organization','PATCH',{name,departments,stage,version:state.config.version});if(live.current){apply(data,true);setNotice('Saved.')}});
 const submit=()=>run(async()=>{await callRef.current('/pilot/feedback','POST',{category,message});if(live.current){setMessage('');setNotice('Feedback submitted.');const b=await callRef.current('/pilot/feedback?page=1');if(live.current){setFeedback(b);setPage(b.page)}}});
 const review=(f,status)=>run(async()=>{await callRef.current('/pilot/feedback/'+f.id,'PATCH',{status,version:f.version});const b=await callRef.current('/pilot/feedback?page='+page);if(live.current){setFeedback(b);setPage(b.page)}});
 return <View style={styles.stack}>
 {error?<ErrorMessage message={words[error]?tt(error):localizedMessage(lang,error)}/>:null}
 {notice?<Text style={styles.hint}>{tt(notice)}</Text>:null}
 <ActionButton label={tt('Refresh')} variant="secondary" disabled={disabled} onPress={()=>run(()=>load(page))}/>{dirty?<Text style={styles.hint}>{tt('Unsaved organization changes')}</Text>:null}{conflict?<ErrorMessage message={tt('Settings changed on server. Reload before saving.')}/>:null}{dirty||conflict?<ActionButton label={tt('Discard draft and reload')} variant="secondary" disabled={disabled} onPress={()=>run(()=>load(page,true))}/>:null}
 {!state? <Text style={styles.hint}>{busy?tt('Loading'):''}</Text>:<>
 <Card style={styles.stack}><Text style={styles.title}>{state.config.name}</Text><Text style={styles.hint}>{tt('Pilot stage')}: {tt(state.config.stage)}</Text>
 {admin?<><Text style={styles.label}>{tt('Organization name')}</Text><TextInput style={styles.input} value={name} onChangeText={setName} maxLength={80} editable={!disabled}/><Text style={styles.label}>{tt('Pilot departments')}</Text><View style={styles.chips}>{Object.entries(modules).map(([k,m])=><ChoiceChip key={k} label={tr(lang,m.label)} selected={departments.includes(k)} disabled={disabled} onPress={()=>setDepartments(v=>v.includes(k)?v.filter(x=>x!==k):[...v,k])}/>)}</View><View style={styles.chips}>{stages[state.config.stage].map(k=><ChoiceChip key={k} label={tt(k)} selected={stage===k} disabled={disabled} onPress={()=>setStage(k)}/>)}</View><ActionButton label={tt('Save organization')} disabled={disabled||conflict||!dirty||!name.trim()} onPress={save}/></>:<Text style={styles.hint}>{state.config.departments.map(k=>tr(lang,modules[k]?.label||k)).join(' · ')}</Text>}</Card>
 <Card style={styles.stack}><Text style={styles.title}>{tt('Onboarding checklist')} · {formatNumber(lang,state.onboarding.completed.length)}/{formatNumber(lang,state.onboarding.required.length)}</Text><Text style={styles.hint}>{tt('Confirm each step only after completing it.')}</Text>{state.onboarding.required.map(k=><ChoiceChip key={k} label={(state.onboarding.completed.includes(k)?'✓ ':'○ ')+tt(k)} selected={state.onboarding.completed.includes(k)} disabled={disabled} onPress={()=>changeCheck(k)}/>)}</Card>
 {state.departments.map(d=><Card key={d.module} style={styles.stack}><Text style={styles.title}>{tr(lang,modules[d.module]?.label||d.module)}</Text><Text>{tt('Managers ready')}: {formatNumber(lang,d.readyManagers)}/{formatNumber(lang,d.managers)}</Text><Text>{tt('Employees ready')}: {formatNumber(lang,d.readyEmployees)}/{formatNumber(lang,d.employees)}</Text><Text>{tt('Pending passwords')}: {formatNumber(lang,d.pendingPassword)}</Text><Text>{tt('Active records')}: {formatNumber(lang,d.activeRecords)}</Text></Card>)}
 <Card style={styles.stack}><Text style={styles.title}>{tt('Pilot feedback')}</Text><Text style={styles.hint}>{tt('Do not include passwords or confidential personal information.')}</Text><View style={styles.chips}>{['bug','usability','workflow','training','other'].map(k=><ChoiceChip key={k} label={tt(k)} selected={category===k} disabled={disabled} onPress={()=>setCategory(k)}/>)}</View><TextInput style={[styles.input,{minHeight:96,textAlignVertical:'top'}]} value={message} onChangeText={setMessage} maxLength={1000} editable={!disabled} multiline placeholder={tt('Describe an issue or suggestion')}/><ActionButton label={tt('Submit feedback')} disabled={disabled||message.trim().length<10} onPress={submit}/></Card>
 <Text style={styles.title}>{tt(admin?'Review feedback':'My feedback')}</Text>
 {feedback&&!feedback.items.length?<Text style={styles.hint}>{tt('No feedback yet.')}</Text>:null}
 {feedback?.items.map(f=><Card key={f.id} style={styles.stack}><Text style={styles.label}>{tt(f.category)} · {tt(f.status)}</Text><Text>{f.message}</Text>{admin?<View style={styles.chips}>{transitions[f.status].map(k=><ChoiceChip key={k} label={tt(k)} disabled={disabled} onPress={()=>review(f,k)}/>)}</View>:null}</Card>)}
 {feedback?.total>20?<View style={styles.chips}><ActionButton label={tt('Previous')} variant="secondary" disabled={disabled||page<=1} onPress={()=>run(()=>load(page-1))}/><ActionButton label={tt('Next')} variant="secondary" disabled={disabled||page*20>=feedback.total} onPress={()=>run(()=>load(page+1))}/></View>:null}
 </>}
 </View>
}
const styles=StyleSheet.create({stack:{gap:spacing.sm},title:{fontSize:17,fontWeight:'700',color:colors.text},label:{fontSize:14,fontWeight:'600',color:colors.text},hint:{fontSize:13,color:colors.muted,lineHeight:20},chips:{flexDirection:'row',flexWrap:'wrap',gap:spacing.xs},input:{borderWidth:1,borderColor:colors.border,borderRadius:radius.input,padding:spacing.sm,minHeight:44,color:colors.text}});
