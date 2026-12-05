import React,{useEffect,useRef,useState,useId} from 'react';
import {tr,isRTL,toSolarHijri,fromSolarHijri,supportsSolarHijri,localizedDigits} from '../../mobile/localization.js';
// State contains the user's draft. Only a valid round-tripped Gregorian ISO date
// reaches the parent form. Invalid drafts set native custom validity and block submit.
export function LocalDateField({lang='en',value='',onChange,required=false,label,disabled=false}){
 const solar=isRTL(lang)&&supportsSolarHijri()&&(!value||!!toSolarHijri(value));
 const [draft,setDraft]=useState(()=>solar?localizedDigits(lang,toSolarHijri(value)):value);
 const input=useRef(null),hint=useId(),last=useRef(value),[invalid,setInvalid]=useState(false);
 const tt=k=>tr(lang,k);
 useEffect(()=>{
  if(last.current!==value){setDraft(solar?localizedDigits(lang,toSolarHijri(value)):value);last.current=value;setInvalid(false);input.current?.setCustomValidity('')}
 },[value,solar,lang]);
 if(!solar)return <span className="local-date"><input type="date" dir="ltr" value={value} required={required} disabled={disabled} aria-label={label} onChange={e=>onChange(e.target.value)}/>{isRTL(lang)&&<small>{tt('Solar Hijri calendar is unavailable on this device. Use the Gregorian date.')}</small>}</span>;
 const change=e=>{
  const raw=e.target.value;setDraft(raw);
  const iso=raw.trim()?fromSolarHijri(raw):'';
  const bad=raw.trim()!==''&&!iso||required&&raw.trim()===''&&raw!=='';
  setInvalid(bad);
  e.target.setCustomValidity(bad?tt(raw.trim()?'Invalid Solar Hijri date':'Date is required'):'');
  if(!bad){last.current=iso;onChange(iso)}
 };
 return <span className="local-date">
  <input ref={input} type="text" dir="ltr" value={draft} required={required} disabled={disabled} aria-label={label+' — '+tt('Afghan Solar Hijri date')} aria-describedby={hint} aria-invalid={invalid||undefined} maxLength={10} placeholder={localizedDigits(lang,'1405/09/14')} onChange={change}/>
  <small id={hint} className={invalid?'date-error':undefined}>{invalid?tt(draft.trim()?'Invalid Solar Hijri date':'Date is required'):tt('Enter year/month/day (Solar Hijri)')}{!invalid&&value&&<span className="date-reference"> · {tt('Gregorian date')}: <bdi dir="ltr">{value}</bdi></span>}</small>
 </span>;
}
