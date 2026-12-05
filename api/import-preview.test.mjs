import test from 'node:test';
import assert from 'node:assert/strict';
import {parseCSV} from './importer.mjs';
import {buildImportPlan} from './import-preview.mjs';
test('strict UTF-8 CSV parsing, quotes and physical source lines',()=>{
 const parsed=parseCSV('\uFEFFexternal_key,name,origin,destination\r\nA,"سلام, کابل",Kabul,Herat\r\nB,"two\nlines",A,B\r\n\r\nC,"a ""quote""",A,B');
 assert.deepEqual(parsed.rows.map(r=>r.line),[2,3,6]);assert.equal(parsed.rows[0].values[1],'سلام, کابل');assert.equal(parsed.rows[2].values[1],'a "quote"');
 for(const input of ['', 'x,x\n1,2','x,\n1,2','x\n"unterminated','x\n"a"b','x\nab"c','x\n'+ 'é'.repeat(250001)])assert.throws(()=>parseCSV(input));
 assert.throws(()=>parseCSV('x\n'+Array.from({length:1001},()=> '1').join('\n')),/1000/);
});
test('strict headers, last valid row wins, and unchanged counts',()=>{
 const h='external_key,name,origin,destination,status\n';
 assert.throws(()=>buildImportPlan('logistics','external_key,name\nA,N',[],1),/Missing columns/);
 assert.throws(()=>buildImportPlan('logistics',h.trim()+',unknown\nA,N,A,B,Pending,x',[],1),/Unknown columns/);
 assert.throws(()=>buildImportPlan('logistics',h,[],1),/no data/);
 const plan=buildImportPlan('logistics',h+'A,first,A,B,Pending\nA,last,A,C,Pending\nA,bad,A,,Pending\nB,bad,A\n',[],1);
 assert.deepEqual(plan.counts,{inserted:1,updated:0,unchanged:0,rejected:2,superseded:1});
 assert.equal(plan.changes[0].row.name,'last');
 const existing=[{id:1,external_key:'A',name:'last',status:'Pending',payload:JSON.stringify({origin:'A',destination:'C'}),version:2}];
 assert.equal(buildImportPlan('logistics',h+'A,last,A,C,Pending',existing,1).counts.unchanged,1);
 assert.notEqual(plan.previewToken,buildImportPlan('logistics',h+'A,last,A,C,Pending',existing,1).previewToken);
});
test('inventory serial reservations include archived records and duplicates in file',()=>{
 const h='external_key,name,serial,location\n';
 const existing=[{id:1,external_key:'A',name:'Asset',status:'Available',payload:'{"serial":"SER-1","location":"Kabul"}',archived_at:'2026-12-05',version:1}];
 const p=buildImportPlan('inventory',h+'B,new,ser-1,Kabul\nC,new,SER-2,Kabul\nD,new,ser-2,Herat',existing,1);
 assert.equal(p.counts.inserted,1);assert.equal(p.counts.rejected,2);
});

test('explicit empty records and malformed row identifiers are visible',()=>{
 const h='external_key,name,origin,destination\n';
 const p=buildImportPlan('logistics',h+'A,valid,Kabul,Herat\nA,short,Kabul\n,,,\n\n',[],1);
 assert.deepEqual(p.counts,{inserted:1,updated:0,unchanged:0,rejected:2,superseded:0});
 assert.equal(p.rows[1].external_key,'A');assert.equal(p.rows[1].duplicate,true);
 assert.equal(p.rows[2].line,4);
});
test('later inventory candidate with conflicting serial falls back to earlier valid row',()=>{
 const h='external_key,name,serial,location\n';
 const p=buildImportPlan('inventory',h+'A,Earlier,SER-A,Kabul\nB,Other,SER-B,Herat\nA,Later,SER-B,Kabul',[],1);
 assert.deepEqual(p.counts,{inserted:2,updated:0,unchanged:0,rejected:1,superseded:0});
 assert.equal(p.changes.find(r=>r.row.external_key==='A').row.name,'Earlier');
});
