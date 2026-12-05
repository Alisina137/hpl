import test from 'node:test';
import assert from 'node:assert/strict';
import {handoverRows,handoverFilename,encodeHandoverPdf} from '../web/src/account-pdf.mjs';
test('handover uses actual creation date and exact temporary password',()=>{
 const account={id:42,name:'Sample employee',email:'sample@example.test',role:'employee',active:true,created_at:'2026-12-05T10:00:00.000Z'};
 const password='Example(\\)2026!';
 const rows=Object.fromEntries(handoverRows(account,password,{name:'Sample admin'},'Inventory'));
 assert.equal(rows['Temporary password'],password);
 assert.equal(rows['Email / login'],account.email);
 assert.equal(rows['Role'],'Employee');assert.match(rows['Created on'],/14:30.*Kabul/);
 assert.equal(rows['First sign-in'],'Password change required');
 assert.equal(handoverFilename(account.id),'fieldops-account-42.pdf');
});
test('PDF object offsets and content stream are valid byte ranges',()=>{
 const data=encodeHandoverPdf(['BT /F1 11 Tf (Sample account) Tj ET']);
 const source=Buffer.from(data).toString('latin1');
 assert.ok(source.startsWith('%PDF-1.7'));
 const start=Number(source.match(/startxref\n(\d+)/)[1]);assert.equal(source.slice(start,start+4),'xref');
 const entries=source.slice(start).split('\n').slice(3,10);
 entries.forEach((entry,i)=>{const offset=Number(entry.slice(0,10));assert.equal(source.slice(offset,offset+7),(i+1)+' 0 obj')});
 assert.match(source,/\/BaseFont \/Courier/);
});

test('long account handovers paginate rather than clip',async()=>{
 const {createAccountPdf}=await import('../web/src/account-pdf.mjs');
 // ASCII-only fixture: browser-independent mock of the text measurement surface.
 globalThis.document={createElement:()=>({getContext:()=>({measureText:value=>({width:value.length*11})})})};
 try{
  const pdf=await createAccountPdf({id:99,name:'W'.repeat(120),email:'w'.repeat(240)+'@example.test',role:'employee',active:true,created_at:'2026-12-05T10:00:00Z'},'W'.repeat(72),{name:'W'.repeat(120)},'Customer Support');
  const data=Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  assert.match(data,/\/Count 2/);assert.match(data,/FIRST SIGN-IN/);assert.match(data,/Page 2/);
 }finally{delete globalThis.document}
});
