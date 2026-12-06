import {modules,requiredFields,fieldOptions,dateFields,multilineFields} from './modules.mjs';
import {departmentDateConflict,departmentDateError} from '../mobile/src/domain/department-workflows.js';
// Strict RFC-style CSV tokenizer. Preserve physical source line numbers.
export function parseCSV(text){
 if(typeof text!=='string'||Buffer.byteLength(text,'utf8')>500000)throw Error('CSV required (max 500 KB UTF-8)');
 if(text.includes('\0'))throw Error('CSV contains an invalid null character');
 text=text.replace(/^\uFEFF/,'');
 const rows=[];let row=[],cell='',quoted=false,closed=false,line=1,start=1;
 const field=()=>{row.push(cell);cell='';closed=false};
 const finish=()=>{const explicit=row.length>0||closed||Boolean(cell.trim());field();if(explicit)rows.push({line:start,values:row});row=[]};
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){
   if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}
   else if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;cell+='\n';line++}
   else cell+=ch;
   continue;
  }
  if(ch===','){field();continue}
  if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;finish();line++;start=line;continue}
  if(closed)throw Error('Line '+line+': unexpected character after closing quote');
  if(ch==='"'){if(cell.length)throw Error('Line '+line+': unexpected quote');quoted=true;continue}
  cell+=ch;
 }
 if(quoted)throw Error('Line '+start+': unclosed quoted field');
 if(row.length||cell.length||closed)finish();
 if(!rows.length)throw Error('CSV is empty');
 const header=rows.shift(),headers=header.values.map(v=>v.trim());
 if(headers.some(h=>!h))throw Error('CSV contains an empty header');
 if(new Set(headers).size!==headers.length)throw Error('Duplicate header names');
 if(rows.length>1000)throw Error('Maximum 1000 data rows per import');
 return {headers,rows:rows.map(r=>({line:r.line,values:r.values}))};
}
export function validateRow(module,row,{legacyStatusOnly=false}={}){
 const spec=modules[module];if(!spec)throw new Error('Unknown workspace');
 if(typeof row.external_key!=='string'||typeof row.name!=='string')throw new Error('External ID and name must be text');
 const external_key=row.external_key.trim();const name=row.name.trim();
 if(!external_key||external_key.length>80||!name||name.length>160)throw new Error('external_key and name are required (max 80/160 characters)');
 const status=row.status||spec.statuses[0];if(!spec.statuses.includes(status))throw new Error('Invalid status');
 const payload={};
 for(const [key,label] of spec.fields){
  if(key==='name')continue;
  const raw=row[key]??'';
  if(typeof raw!=='string')throw new Error(label+' must be text');
  const value=raw.trim(),max=multilineFields.includes(key)?1000:500;
  if(value.length>max)throw new Error(label+' must contain at most '+max+' characters');
  if(!legacyStatusOnly){
   if(requiredFields[module].includes(key)&&!value)throw new Error(label+' is required');
   if(value&&fieldOptions[key]&&!fieldOptions[key].includes(value))throw new Error('Invalid '+label.toLowerCase());
   if(value&&dateFields.includes(key)){
    const date=new Date(value+'T00:00:00Z');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)throw new Error(label+' must be a valid date (YYYY-MM-DD)');
   }
  }
  payload[key]=value;
 }
 if(!legacyStatusOnly&&departmentDateConflict(module,payload))throw Error(departmentDateError);
 return {external_key,name,status,payload};
}
