export const collaborationMessages=Object.freeze({
 "Collaboration": [
  "همکاری",
  "همکاري"
 ],
 "Workflow comment": [
  "نظر کاری",
  "کاري تبصره"
 ],
 "Review requested": [
  "درخواست بررسی",
  "د کتنې غوښتنه"
 ],
 "Review approved": [
  "بررسی تأیید شد",
  "کتنه تایید شوه"
 ],
 "Review changes requested": [
  "درخواست اصلاحات",
  "د بدلونونو غوښتنه"
 ],
 "A record is ready for review.": [
  "یک سابقه آماده بررسی است.",
  "یو ریکارډ کتنې ته چمتو دی."
 ],
 "A record review was approved.": [
  "بررسی سابقه تأیید شد.",
  "د ریکارډ کتنه تایید شوه."
 ],
 "A reviewer requested changes.": [
  "بررسی‌کننده اصلاحات خواسته است.",
  "کتونکي بدلونونه غوښتي دي."
 ],
 "A record comment was added.": [
  "نظری به سابقه افزوده شد.",
  "ریکارډ ته تبصره زیاته شوه."
 ],
 "Request review": [
  "درخواست بررسی",
  "کتنه وغواړئ"
 ],
 "Approve review": [
  "تأیید بررسی",
  "کتنه تایید کړئ"
 ],
 "Request changes": [
  "درخواست اصلاحات",
  "بدلونونه وغواړئ"
 ],
 "Add comment": [
  "افزودن نظر",
  "تبصره زیاته کړئ"
 ],
 "Review note or comment": [
  "یادداشت بررسی یا نظر",
  "د کتنې یادښت یا تبصره"
 ],
 "Do not include passwords or sensitive personal details.": [
  "رمز عبور یا اطلاعات شخصی حساس را وارد نکنید.",
  "پټنوم یا حساس شخصي معلومات مه لیکئ."
 ],
 "Review applies to this record version only.": [
  "بررسی فقط برای همین نسخه سابقه است.",
  "کتنه یوازې د ریکارډ همدې نسخې ته ده."
 ],
 "No review for this version.": [
  "برای این نسخه بررسی وجود ندارد.",
  "د دې نسخې لپاره کتنه نشته."
 ],
 "No collaboration activity yet.": [
  "هنوز فعالیت همکاری وجود ندارد.",
  "لا د همکارۍ فعالیت نشته."
 ],
 "Recent collaboration activity": [
  "فعالیت اخیر همکاری",
  "د همکارۍ وروستی فعالیت"
 ],
 "Record changed. Reload before continuing.": [
  "سابقه تغییر کرد. پیش از ادامه دوباره بارگیری کنید.",
  "ریکارډ بدل شو. تر دوام مخکې یې بیا پورته کړئ."
 ],
 "Enter a valid note (1–500 characters).": [
  "یادداشت معتبر وارد کنید (۱–۵۰۰ حرف).",
  "سم یادښت ولیکئ (۱–۵۰۰ توري)."
 ],
 "Review already requested or decided. Refresh the record.": [
  "بررسی قبلاً درخواست یا تصمیم‌گیری شده است. سابقه را تازه کنید.",
  "کتنه مخکې غوښتل شوې یا پرېکړه شوې ده. ریکارډ تازه کړئ."
 ],
 "Review changed. Refresh and try again.": [
  "بررسی تغییر کرد. تازه کنید و دوباره تلاش کنید.",
  "کتنه بدله شوه. تازه یې کړئ او بیا هڅه وکړئ."
 ]
});
const actionLabels={'workflow comment':'Workflow comment','review requested':'Review requested','review approved':'Review approved','review changes requested':'Review changes requested'};
export const collaborationText=(lang,key,fallback)=>collaborationMessages[actionLabels[key]||key]?.[lang==='fa'?0:lang==='ps'?1:-1]??fallback(lang,actionLabels[key]||key);
export const collaborationPath=record=>'/'+record.module+'/records/'+record.id+'/collaboration';
export const noteRequired=action=>action==='comment'||action==='reject';
export const validNote=(action,note)=>typeof note==='string'&&!note.includes('\0')&&note.trim().length<=500&&(!noteRequired(action)||!!note.trim());
