import test from 'node:test';
import assert from 'node:assert/strict';
import {safeCsvCell,serializeCsv,exportFields,exportOptions} from './csv-export.mjs';
import {recordFilters} from './record-filters.mjs';
import {parseCSV} from './importer.mjs';
import {keys} from './modules.mjs';
test('CSV formula protection, UTF-8, quotes and multiline cells',()=>{
 for(const value of ['=1+1','+1','-1','@SUM(A1)','  =1','\ttext','\rtext','\ntext','\uFEFF=1','＝1','＋1','－1','＠1'])assert.ok(safeCsvCell(value).startsWith('"\''));
 assert.equal(safeCsvCell('سلام, "کابل"'),'"سلام, ""کابل"""');
 const csv=serializeCsv(['name','description'],[{name:'Dari دری',description:'first\nsecond, "quoted"'}]);
 assert.equal(csv.charCodeAt(0),0xFEFF);assert.deepEqual(parseCSV(csv).rows[0].values,['Dari دری','first\nsecond, "quoted"']);
 assert.equal(serializeCsv(['name'],[],{bom:false}),'"name"\r\n');
});
test('all five departments have canonical import columns and report metadata',()=>{
 for(const module of keys){const input=exportFields(module,'import'),report=exportFields(module,'report');assert.deepEqual(report.slice(0,input.length),input);assert.ok(report.includes('version'));assert.ok(report.includes('assigned_employee'));assert.equal(new Set(report).size,report.length)}
 assert.throws(()=>exportOptions('support',{bom:'bad'}),/encoding/);
 assert.throws(()=>exportFields('support','bad'),/format/);
});
test('shared record filter validation and search escaping',()=>{
 const user={id:9,role:'manager'},filter=recordFilters('logistics',{q:'a_%',status:'Pending',assignment:'mine',archive:'archived'},user);
 assert.equal(filter.args[1],'%a\\_\\%%');assert.equal(filter.args.at(-1),9);assert.match(filter.where,/archived_at IS NOT NULL/);
 assert.throws(()=>recordFilters('logistics',{archive:'archived'},{role:'employee'}),/Archive access/);
 assert.throws(()=>recordFilters('logistics',{status:'Open'},user),/Invalid status/);
});
