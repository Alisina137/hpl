import React,{useEffect,useState} from 'react';
const words={en:['Show password','Hide password'],fa:['نمایش رمز عبور','پنهان کردن رمز عبور'],ps:['پټنوم ښکاره کړئ','پټنوم پټ کړئ']};
export function PasswordField({lang='en',value,disabled,autoComplete='current-password',...props}){
 const [visible,setVisible]=useState(false);
 useEffect(()=>{if(!value||disabled)setVisible(false)},[value,disabled]);
 const label=(words[lang]||words.en)[visible?1:0];
 return <span className="password-field"><input {...props} value={value} disabled={disabled} autoComplete={autoComplete} type={visible?'text':'password'} spellCheck={false} autoCapitalize="none" dir="ltr"/><button type="button" className="password-toggle" disabled={disabled} aria-label={label} aria-pressed={visible} title={label} onMouseDown={event=>event.preventDefault()} onClick={()=>setVisible(v=>!v)}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{visible&&<path d="m3 3 18 18" strokeWidth="2"/>}</svg></button></span>;
}
