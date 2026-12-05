import {modules,requiredFields,fieldOptions,dateFields} from './modules.mjs';
export function parseCSV(text){
 const rows=[];let row=[],cell='',quoted=false;
 for(let i=0;i<text.length;i++){
  const ch=text[i];
  if(quoted){if(ch==='"'&&text[i+1]==='"'){cell+='"';i++}else if(ch==='"')quoted=false;else cell+=ch}
  else if(ch==='"')quoted=true;else if(ch===','){row.push(cell);cell=''}else if(ch==='\n'){row.push(cell.replace(/\r$/,''));rows.push(row);row=[];cell=''}else cell+=ch;
 }
 if(quoted)throw new Error('Unclosed quoted field');
 if(row.length||cell){row.push(cell.replace(/\r$/,''));rows.push(row)}
 if(!rows.length)return [];
 const headers=rows.shift().map(x=>x.trim().replace(/^\uFEFF/,''));
 if(new Set(headers).size!==headers.length)throw new Error('Duplicate header names');
 return rows.filter(r=>r.some(v=>v.trim())).map((r,i)=>{
  if(r.length!==headers.length)throw new Error(`Row ${i+2}: expected ${headers.length} columns, got ${r.length}`);
  return Object.fromEntries(headers.map((h,n)=>[h,r[n].trim()]));
 });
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
  const value=raw.trim(),max=['description','field_note','note'].includes(key)?1000:500;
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
 return {external_key,name,status,payload};
}
