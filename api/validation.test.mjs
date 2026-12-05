import test from 'node:test';
import assert from 'node:assert/strict';
import {validateRow} from './importer.mjs';
test('department required fields, valid dates and typed fields',()=>{
 const base={external_key:' ID ',name:' Record '};
 for(const module of ['operations','logistics','recruitment','inventory','support'])assert.throws(()=>validateRow(module,base),/required/);
 assert.equal(validateRow('operations',{...base,location:'Kabul',description:'Task',priority:'Normal'}).external_key,'ID');
 assert.throws(()=>validateRow('logistics',{...base,origin:'A',destination:'B',expected_date:'2026-02-30'}),/valid date/);
 assert.equal(validateRow('logistics',{...base,origin:'A',destination:'B',expected_date:'2028-02-29'}).payload.expected_date,'2028-02-29');
 assert.throws(()=>validateRow('inventory',{...base,serial:123,location:'A'}),/text/);
 assert.throws(()=>validateRow('support',{...base,channel:'Invalid',description:'Task'}),/Invalid/);
 assert.throws(()=>validateRow('support',{...base,channel:'Email',description:'x'.repeat(1001)}),/at most/);
 assert.equal(validateRow('operations',{...base,status:'Assigned'},{legacyStatusOnly:true}).status,'Assigned');
});
