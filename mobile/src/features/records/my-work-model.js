import {cardFields,defaultRecordOptions} from './model.js';
import {scheduleFields} from './calendar-model.js';
export const myWorkDefaultMetric='outstanding';
export const myWorkTabs=Object.freeze([['outstanding','Active work'],['attention','Needs attention'],['finished','Finished'],['all','All work']]);
export const recordBrowseTabs=Object.freeze([['outstanding','Unfinished records'],['attention','Needs attention'],['finished','Finished records'],['all','All records']]);
export function recordBrowseSelection(metric,filter,options=defaultRecordOptions){
 if(options.archive!=='active')return 'archive';
 return myWorkSelection(metric,filter,options);
}
export function recordBrowseFilterCount(metric,filter,options=defaultRecordOptions){
 return myWorkFilterCount(metric,filter,options)+Number(options.archive!=='active')+Number(!!options.assigneeId||options.assignment!=='all');
}
export const myWorkExtraQueues=module=>[['inProgress','In progress'],...(Object.hasOwn(scheduleFields,module)?[['dueToday','Due today'],['overdue','Overdue'],['upcoming','Upcoming work']]:[])];
export function myWorkSelection(metric,filter,options=defaultRecordOptions){
 if(options.date)return 'schedule';
 if(filter)return 'custom';
 return myWorkTabs.some(([key])=>key===(metric||'all'))?metric||'all':'custom';
}
export function myWorkFilterCount(metric,filter,options=defaultRecordOptions){return Number(myWorkSelection(metric,filter,options)==='custom')+Number(!!filter&&!!metric&&!myWorkTabs.some(([k])=>k===metric))+Number(!!options.fieldValue)+Number(options.sort!=='recent')+Number(!!options.date)}
export function compactWorkFields(module,payload){const fields=cardFields(module,payload).filter(([k])=>k!=='priority');const schedule=scheduleFields[module];return [...fields.filter(([k])=>k===schedule),...fields.filter(([k])=>k!==schedule)].slice(0,2)}
export const myWorkMessages=Object.freeze({
 'Unfinished records':['سوابق ناتمام','نابشپړ ریکارډونه'],
 'Department records':['سوابق بخش','د څانګې ریکارډونه'],
 'Search department records':['جستجوی سوابق بخش','د څانګې ریکارډونه ولټوئ'],
 'No active records':['سابقه فعالی نیست','فعال ریکارډ نشته'],
 'No finished records':['سابقه پایان‌یافته‌ای نیست','بشپړ ریکارډ نشته'],
 'No records need attention':['سابقه‌ای نیاز به توجه ندارد','هیڅ ریکارډ پاملرنې ته اړتیا نه لري'],
 'Filtered records':['سوابق فیلترشده','چاڼ شوي ریکارډونه'],
 'Records in this workspace':['سوابق این بخش','د دې څانګې ریکارډونه'],
 'Active work':['کارهای فعال','فعالې دندې'],
 'Finished':['پایان‌یافته','بشپړې شوې'],
 'All work':['همه کارها','ټولې دندې'],
 'Your assigned work':['کارهای واگذارشده به شما','ستاسې سپارل شوې دندې'],
 'Search your work':['جستجوی کارهای شما','خپلې دندې ولټوئ'],
 'More filters':['فیلترهای بیشتر','نور چاڼونه'],
 'Work items':['کارها','دندې'],
 'No active work':['کار فعالی نیست','فعاله دنده نشته'],
 'No finished work':['کار پایان‌یافته‌ای نیست','بشپړه دنده نشته'],
 'No work needs attention':['کاری نیاز به توجه ندارد','هیڅ دنده پاملرنې ته اړتیا نه لري'],
 'Open details':['مشاهده جزئیات','جزئیات وګورئ'],
 'Clear search':['پاک کردن جستجو','لټون پاک کړئ'],
 'Hide filters':['پنهان کردن فیلترها','چاڼونه پټ کړئ'],
 'Hide calendar':['پنهان کردن تقویم','کلیزه پټه کړئ'],
 'High priority':['اولویت بالا','لوړ لومړیتوب'],
 'Filtered work':['کارهای فیلترشده','چاڼ شوې دندې'],
 'No assigned work':['کاری به شما واگذار نشده','تاسو ته دنده نه ده سپارل شوې']
});
export const myWorkText=(lang,key,fallback)=>myWorkMessages[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??fallback(lang,key);
