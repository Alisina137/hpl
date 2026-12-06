import {collaborationMessages} from '../records/collaboration-model.js';
export const notificationKinds=Object.freeze({assignment:'Assignment changed',status:'Status changed',record:'Record updated',dueToday:'Due today',overdue:'Overdue',upcoming:'Upcoming work'});
export const isReminder=n=>['dueToday','overdue','upcoming'].includes(n.kind);
export const noticeFilters=[['all','All notifications'],['unread','Unread'],['activity','Activity'],['reminders','Reminders']];
export function visibleNotices(items,filter){return items.filter(n=>filter==='all'||filter==='unread'&&!n.read||filter==='activity'&&!isReminder(n)||filter==='reminders'&&isReminder(n))}
export function badgeLabel(n){return n>99?'99+':n>0?String(n):''}
export const notificationMessages=Object.freeze({
 ...collaborationMessages,
"New assignment":["وظیفه جدید","نوې دنده"],
"A new record was assigned to you.":["یک سابقه جدید به شما واگذار شد.","یو نوی ریکارډ تاسو ته وسپارل شو."],
"Record created and assigned":["سابقه ایجاد و واگذار شد","ریکارډ جوړ او وسپارل شو"],
"A new record was created and assigned.":["یک سابقه جدید ایجاد و واگذار شد.","یو نوی ریکارډ جوړ او وسپارل شو."],
"Your assignment and record information changed.":["وظیفه و اطلاعات سابقه شما تغییر کرد.","ستاسې دنده او د ریکارډ معلومات بدل شول."],
"A record was assigned to you.":["یک سابقه به شما واگذار شد.","یو ریکارډ تاسو ته وسپارل شو."],
"The record assignment was removed.":["واگذاری سابقه لغو شد.","د ریکارډ سپارنه لغوه شوه."],
"The assignment and record information changed.":["واگذاری و اطلاعات سابقه تغییر کرد.","سپارنه او د ریکارډ معلومات بدل شول."],
"The record assignment changed.":["واگذاری سابقه تغییر کرد.","د ریکارډ سپارنه بدله شوه."],
"The record status and other information changed.":["وضعیت و سایر اطلاعات سابقه تغییر کرد.","د ریکارډ حالت او نور معلومات بدل شول."],
"The record status changed.":["وضعیت سابقه تغییر کرد.","د ریکارډ حالت بدل شو."],
"Record created":["سابقه ایجاد شد","ریکارډ جوړ شو"],
"A new record was created.":["یک سابقه جدید ایجاد شد.","یو نوی ریکارډ جوړ شو."],
"A field note was updated.":["یادداشت ساحوی به‌روز شد.","ساحوي یادښت تازه شو."],
"An attachment was added.":["یک ضمیمه افزوده شد.","یوه ضمیمه زیاته شوه."],
"An attachment was removed.":["یک ضمیمه حذف شد.","یوه ضمیمه ړنګه شوه."],
"Record information changed.":["اطلاعات سابقه تغییر کرد.","د ریکارډ معلومات بدل شول."],
 'Notifications':['اعلان‌ها','خبرتیاوې'],'All notifications':['همه اعلان‌ها','ټولې خبرتیاوې'],'Unread':['خوانده نشده','نا لوستل شوي'],'Reminders':['یادآوری‌ها','یادونې'],'Assignment changed':['تعیین وظیفه تغییر کرد','د دندې ټاکنه بدله شوه'],'Status changed':['وضعیت تغییر کرد','حالت بدل شو'],'Record updated':['سابقه به‌روز شد','ریکارډ تازه شو'],'Mark as read':['علامت خوانده شده','لوستل شوی وټاکئ'],'Mark all as read':['علامت همه خوانده شده','ټول لوستل شوي وټاکئ'],'No notifications':['اعلانی نیست','خبرتیا نشته'],'No notifications match this filter.':['اعلانی مطابق این فیلتر نیست.','له دې چاڼ سره خبرتیا نشته.'],'Push notifications':['اعلان‌های گوشی','د ټیلیفون خبرتیاوې'],'Enable push notifications':['فعال‌سازی اعلان‌های گوشی','د ټیلیفون خبرتیاوې فعال کړئ'],'Disable push notifications':['غیرفعال کردن اعلان‌های گوشی','د ټیلیفون خبرتیاوې بند کړئ'],'Push is not configured on the server. In-app notifications still work.':['اعلان گوشی در سرور تنظیم نشده است. اعلان داخل برنامه فعال است.','د ټیلیفون خبرتیاوې په سرور نه دي تنظیم شوي. د اپ دننه خبرتیاوې کار کوي.'],'Push registration failed. Check Android permissions and configuration.':['ثبت اعلان گوشی ناموفق بود. مجوزها و تنظیمات اندروید را بررسی کنید.','خبرتیا ثبت نه شوه. د Android اجازه او تنظیمات وګورئ.'],'Push enabled for this sign-in.':['اعلان گوشی برای این ورود فعال شد.','د دې ننوتلو لپاره خبرتیا فعاله شوه.'],'Push disabled.':['اعلان گوشی غیرفعال شد.','د ټیلیفون خبرتیا بنده شوه.'],'Notification permission was not granted.':['مجوز اعلان داده نشد.','د خبرتیا اجازه ورنه کړل شوه.'],'Current notifications, not the complete audit history.':['اعلان‌های فعلی، نه تمام تاریخچه فعالیت.','اوسنۍ خبرتیاوې، نه د فعالیت بشپړه تاریخچه.'],'Open record':['باز کردن سابقه','ریکارډ خلاص کړئ'],'Notifications unavailable':['اعلان‌ها در دسترس نیستند','خبرتیاوې نشته'],'Current status':['وضعیت فعلی','اوسنی حالت'],'Deadline':['مهلت','وروستۍ نېټه'],'Recent activity and upcoming work':['فعالیت اخیر و کارهای پیش رو','وروستی فعالیت او راتلونکې دندې'],'Push messages contain no record details.':['پیام‌های اعلان شامل جزئیات سوابق نیستند.','خبرتیاوې د ریکارډ جزئیات نه لري.']
});
export function notificationText(lang,key,fallback){return notificationMessages[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??fallback(lang,key)}
