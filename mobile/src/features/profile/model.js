import {tabsFor} from '../../navigation/routes.js';
export const languageOptions=Object.freeze([['en','English'],['fa','دری'],['ps','پښتو']]);
export const profileMessages=Object.freeze({
 'Account details':['جزئیات حساب','د حساب جزئیات'],
 'Quick access':['دسترسی سریع','چټک لاسرسی'],
 'Preferences':['ترجیحات','غوره تنظیمات'],
 'Change password':['تغییر رمز عبور','پټنوم بدل کړئ'],
 'Account created':['تاریخ ایجاد حساب','د حساب جوړېدو نېټه'],
 'Managed by your administrator':['توسط مدیر شما مدیریت می‌شود','ستاسو د مدیر له خوا اداره کېږي'],
 'Contact your administrator to change your name, email or access.':['برای تغییر نام، ایمیل یا دسترسی با مدیر خود تماس بگیرید.','د نوم، برېښنالیک یا لاسرسي بدلولو لپاره له خپل مدیر سره اړیکه ونیسئ.'],
 'Refresh profile':['تازه‌سازی پروفایل','پروفایل تازه کړئ'],
 'Current language':['زبان فعلی','اوسنۍ ژبه'],
 'Other sessions':['نشست‌های دیگر','نورې ناستې'],
 'Session information unavailable':['اطلاعات نشست در دسترس نیست','د ناستې معلومات نشته'],
 'Showing last loaded session information':['نمایش آخرین اطلاعات دریافت‌شده نشست','د ناستې وروستي ترلاسه شوي معلومات ښودل کېږي'],
 'No other active sessions':['نشست فعال دیگری وجود ندارد','بله فعاله ناسته نشته'],
 'Sign out of this device?':['از این دستگاه خارج می‌شوید؟','له دې وسیلې وځئ؟'],
 'You will need your password to sign in again.':['برای ورود دوباره به رمز عبور نیاز دارید.','د بیا ننوتلو لپاره پټنوم ته اړتیا لرئ.'],
 'Inactive':['غیرفعال','غیرفعال'],
 'At least 10 characters':['حداقل ۱۰ نویسه','لږ تر لږه ۱۰ توري'],
 'At most 72 UTF-8 bytes':['حداکثر ۷۲ بایت UTF-8','تر ۷۲ UTF-8 بایټو پورې'],
 'Different from current password':['متفاوت از رمز عبور فعلی','له اوسني پټنوم سره توپیر لري'],
 'Passwords match':['رمزهای عبور یکسان هستند','پټنومونه سره سمون لري'],
 'Discard password changes?':['تغییرات رمز عبور حذف شوند؟','د پټنوم بدلونونه لغوه شي؟'],
 'Profile refreshed.':['پروفایل تازه شد.','پروفایل تازه شو.'],
 'Account settings':['تنظیمات حساب','د حساب تنظیمات'],
 'Language':['زبان','ژبه'],
 'Current password':['رمز عبور فعلی','اوسنی پټنوم'],
 'New password':['رمز عبور جدید','نوی پټنوم'],
 'Confirm password':['تأیید رمز عبور','پټنوم تایید کړئ'],
 'Save new password':['ثبت رمز عبور جدید','نوی پټنوم خوندي کړئ']
});
export function profileShortcuts(role){return tabsFor(role).filter(t=>t.key!=='profile')}
export function profileText(lang,key,fallback){return profileMessages[key]?.[lang==='fa'?0:lang==='ps'?1:-1]??fallback(lang,key)}
export function utf8Length(value){let n=0;for(const c of value){const cp=c.codePointAt(0);n+=cp<=127?1:cp<=2047?2:cp<=65535?3:4}return n}
export function passwordRules(current,next,confirm){return {min:next.length>=10,max:utf8Length(next)<=72,different:!!current&&!!next&&current!==next,match:!!next&&next===confirm}}
export function canSavePassword(current,next,confirm){return !!current&&Object.values(passwordRules(current,next,confirm)).every(Boolean)}
export function profileInitials(name){return String(name??'').trim().split(/\s+/u).filter(Boolean).slice(0,2).map(s=>Array.from(s)[0]).join('').toUpperCase()||'•'}
