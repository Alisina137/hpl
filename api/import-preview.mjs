import {createHash} from 'node:crypto';
import {modules,requiredFields,normalizeSerial,statusChoices,requiresReason} from './modules.mjs';
import {parseCSV,validateRow} from './importer.mjs';

export function buildImportPlan(module,csv,existing,actorId){
 const spec=modules[module];
 if(!spec)throw Error('Unknown workspace');
 const {headers,rows}=parseCSV(csv);
 const fields=spec.fields.map(([key])=>key).filter(key=>key!=='name');
 const required=['external_key','name',...requiredFields[module]];
 const permitted=new Set(['external_key','name',...fields,'status','reason']);
 const missing=required.filter(key=>!headers.includes(key)),unknown=headers.filter(key=>!permitted.has(key));
 if(missing.length||unknown.length)throw Error([missing.length?'Missing columns: '+missing.join(', '):'',unknown.length?'Unknown columns: '+unknown.join(', ')+'. Rename or remove these columns before uploading.':''].filter(Boolean).join('. '));
 if(!rows.length)throw Error('CSV contains headers but no data rows');
 const byKey=new Map(existing.map(r=>[r.external_key,r]));
 const serialOwners=new Map(module==='inventory'?existing.map(r=>[normalizeSerial(JSON.parse(r.payload).serial),r.external_key]).filter(([serial])=>serial):[]);
 const outcomes=[],winners=new Map(),keyCounts=new Map();
 for(const item of rows){
  const outcome={line:item.line,external_key:'',name:'',action:'rejected',message:'',duplicate:false};
  outcomes.push(outcome);
  if(item.values.length!==headers.length){outcome.message='Expected '+headers.length+' columns, got '+item.values.length;continue}
  const values=Object.fromEntries(headers.map((key,index)=>[key,item.values[index]]));
  const key=String(values.external_key||'').trim(),prior=byKey.get(key);
  outcome.external_key=key;outcome.name=String(values.name||'').trim();
  if(key)keyCounts.set(key,(keyCounts.get(key)||0)+1);
  try{
   if(prior?.archived_at)throw Error('Restore archived record before importing updates');
   const previous=prior?JSON.parse(prior.payload):{};
   const row=validateRow(module,{...previous,...values,status:values.status||prior?.status||spec.statuses[0]});
   const reason=String(values.reason||'').trim();
   if(reason.length>500)throw Error('Reason must contain at most 500 characters');
   if(prior&&row.status!==prior.status){
    if(!statusChoices(module,prior.status,'manager').includes(row.status))throw Error('Invalid status transition: '+prior.status+' → '+row.status);
    if(requiresReason(module,prior.status,row.status)&&!reason)throw Error('A reason is required for this status transition');
   }
   if(module==='inventory'){
    const owner=serialOwners.get(normalizeSerial(row.payload.serial));
    if(owner&&owner!==key)throw Error('Inventory serial number already exists');
   }
   const unchanged=prior&&prior.name===row.name&&prior.status===row.status&&fields.every(field=>String(previous[field]??'')===String(row.payload[field]??''));
   const old=winners.get(key);
   if(old){old.outcome.action='superseded';old.outcome.message='Later valid row for this external ID wins'}
   outcome.action=prior?(unchanged?'unchanged':'updated'):'inserted';
   outcome.message=prior?(unchanged?'Already matches existing record':'Existing record will be updated; assignment preserved'):'New record';
   winners.set(key,{row,prior,outcome,reason});
  }catch(error){outcome.message=error.message}
 }
 const usedSerials=new Set(),changes=[];
 for(const entry of [...winners.values()].sort((a,b)=>a.outcome.line-b.outcome.line)){
  if(module==='inventory'){
   const serial=normalizeSerial(entry.row.payload.serial);
   if(usedSerials.has(serial)){entry.outcome.action='rejected';entry.outcome.message='Inventory serial is repeated under another external ID in this file';continue}
   usedSerials.add(serial);
  }
  if(entry.outcome.action!=='unchanged')changes.push(entry);
 }
 for(const outcome of outcomes)outcome.duplicate=(keyCounts.get(outcome.external_key)||0)>1||byKey.has(outcome.external_key);
 const counts={inserted:0,updated:0,unchanged:0,rejected:0,superseded:0};
 for(const row of outcomes)counts[row.action]++;
 const snapshot=[...winners.values()].map(e=>[e.row.external_key,e.prior?.id??null,e.prior?.version??null,e.outcome.action]);
 const previewToken=createHash('sha256').update(JSON.stringify([module,String(actorId),csv,snapshot,outcomes])).digest('hex');
 return {previewToken,headers,required,rows:outcomes,counts,changes};
}
export function publicPreview(plan){const {changes,...result}=plan;return result}
