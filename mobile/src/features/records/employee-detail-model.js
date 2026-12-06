import {modules} from '../../domain/modules.js';
import {canUpdateRecord} from '../../domain/presentation.js';
export function taskInfoFields(record){return (modules[record?.module]?.fields||[]).filter(([key])=>key!=='name'&&key!=='field_note'&&String(record.payload?.[key]??'').trim()!=='').map(([key,label])=>[key,label,record.payload[key]])}
export function employeeUpdateBody(user,record,status,note){if(user?.role!=='employee'||!canUpdateRecord(user,record)||!Number.isInteger(record.version)||record.version<1||typeof note!=='string'||note.length>1000)return null;
 if(status!==record.status&&!(record.allowed_statuses||[]).includes(status))return null;
 const body={version:record.version};if(status!==record.status)body.status=status;if(note.trim()!==String(record.payload?.field_note??'').trim())body.field_note=note.trim();return Object.keys(body).length>1?body:null}
export const employeeDetailMessages=Object.freeze({
 'Task update':['به‌روزرسانی کار','د دندې تازه کول'],
 'Task information':['اطلاعات کار','د دندې معلومات'],
 'Choose next status':['وضعیت بعدی را انتخاب کنید','راتلونکی حالت وټاکئ'],
 'Keep current status':['حفظ وضعیت فعلی','اوسنی حالت وساتئ'],
 'No further status change':['تغییر وضعیت دیگری ممکن نیست','نور حالت نه شي بدلېدای'],
 'Save task update':['ذخیره به‌روزرسانی کار','د دندې بدلون خوندي کړئ'],
 'Task update saved':['به‌روزرسانی کار ذخیره شد','د دندې بدلون خوندي شو'],
 'Record details could not be refreshed. Reload before saving again.':['جزئیات سابقه تازه نشد. پیش از ذخیره دوباره بارگیری کنید.','د ریکارډ جزئیات تازه نه شول. له بیا خوندي کولو مخکې یې پورته کړئ.'],
 'Save outcome uncertain. Reload the latest record before trying again.':['نتیجه ذخیره نامشخص است. پیش از تلاش دوباره آخرین سابقه را بارگیری کنید.','د خوندي کولو پایله نامعلومه ده. له بیا هڅې مخکې وروستی ریکارډ پورته کړئ.'],
 'Task metadata':['جزئیات تکمیلی کار','د دندې نور جزئیات'],
 'Read-only record':['سابقه فقط خواندنی','یوازې لوستونکی ریکارډ'],
 'Private details are available only on records assigned to you.':['جزئیات محرمانه تنها برای سوابق واگذارشده به شما قابل مشاهده است.','محرم جزئیات یوازې هغو ریکارډونو کې لیدل کېږي چې تاسو ته سپارل شوي دي.'],
 'No additional task information':['اطلاعات بیشتری برای کار موجود نیست','د دندې نور معلومات نشته'],
 'Review changes':['بررسی تغییرات','بدلونونه وګورئ'],
 'Save status change?':['تغییر وضعیت ذخیره شود؟','د حالت بدلون خوندي شي؟']
});
export const employeeDetailText=(lang,key,fallback)=>employeeDetailMessages[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??fallback(lang,key);
