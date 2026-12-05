import {modules} from './modules.mjs';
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
export function validateRow(module,row){
 const spec=modules[module];if(!spec)throw new Error('Unknown workspace');
 const external_key=String(row.external_key||'').trim();const name=String(row.name||'').trim();
 if(!external_key||external_key.length>80||!name||name.length>160)throw new Error('external_key and name are required (max 80/160 characters)');
 const status=row.status||spec.statuses[0];if(!spec.statuses.includes(status))throw new Error('Invalid status');
 const payload={};for(const [key] of spec.fields)if(key!=='name')payload[key]=String(row[key]||'').slice(0,500);
 return {external_key,name,status,payload};
}
