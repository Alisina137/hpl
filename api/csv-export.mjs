import {modules} from './modules.mjs';
export function safeCsvCell(value){
 let str=String(value??'');
 // Neutralize spreadsheet formulas, including leading whitespace and control prefixes.
 if(/^[\s\uFEFF]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/u.test(str)||/^[\t\r\n]/.test(str))str="'"+str;
 return '"'+str.replaceAll('"','""')+'"';
}
export function serializeCsv(fields,rows,{bom=true}={}){
 return (bom?'\uFEFF':'')+[fields.map(safeCsvCell).join(','),...rows.map(row=>fields.map(key=>safeCsvCell(row[key])).join(','))].join('\r\n')+'\r\n';
}
export function exportFields(module,format){
 if(!Object.hasOwn(modules,module))throw Error('Unknown workspace');
 const base=['external_key','name',...modules[module].fields.map(([key])=>key).filter(key=>key!=='name'),'status'];
 if(format==='import')return base;
 if(format==='report')return [...base,'assigned_to','assigned_employee','created_at','updated_at','archived_at','version'];
 throw Error('Invalid export format');
}
export function exportOptions(module,query){
 const format=String(query.format||'report'),bom=String(query.bom??'1');
 if(!['0','1'].includes(bom))throw Error('Invalid encoding option');
 const allowed=exportFields(module,format),columns=query.columns??'';
 if(typeof columns!=='string'||columns.length>2000)throw Error('Invalid export columns');
 const fields=columns?columns.split(','):allowed;
 if(columns&&(format!=='report'||new Set(fields).size!==fields.length||fields.some(k=>!allowed.includes(k))))throw Error('Invalid export columns');
 return {format,bom:bom==='1',fields};
}
export function exportRow(row,people){
 const payload=JSON.parse(row.payload);
 return {...payload,external_key:row.external_key,name:row.name,status:row.status,assigned_to:row.assigned_to,assigned_employee:row.assigned_to==null?'':people.get(String(row.assigned_to))||'',created_at:row.created_at,updated_at:row.updated_at,archived_at:row.archived_at,version:row.version};
}
