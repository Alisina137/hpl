import test from 'node:test';
import assert from 'node:assert/strict';
import {handoverRows,handoverFilename,encodeHandoverPdf,handoverInstructions,isHighlightedField,HANDOVER_APP_NAME} from '../web/src/account-pdf.mjs';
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

test('essential fields and employee-specific Play Store instructions',()=>{
 const rows=handoverRows({id:1,name:'Test',email:'test@example.test',role:'employee',active:true},'Temporary123!',{name:'Admin'},'Inventory');
 assert.deepEqual(rows.filter(([label])=>isHighlightedField(label)).map(([label])=>label),['Full name','Email / login','Temporary password','Workspace','Sign-in field']);
 assert.equal(HANDOVER_APP_NAME,'DHL');
 assert.match(handoverInstructions('employee')[0],/DHL.*Google Play Store.*once it is published/);
 for(const role of ['manager','admin'])assert.ok(handoverInstructions(role).every(line=>!line.includes('Play Store')));
});
test('employee PDF contains highlighted rows and provisional app instructions',async()=>{
 const {createAccountPdf}=await import('../web/src/account-pdf.mjs');
 globalThis.document={createElement:()=>({getContext:()=>({measureText:value=>({width:value.length*11})})})};
 try{
  const account={id:42,name:'Sample employee',email:'sample@example.test',role:'employee',active:true,created_at:'2026-12-05T10:00:00Z'};
  const pdf=await createAccountPdf(account,'Example2026!',{name:'Administrator'},'Inventory');
  const data=Buffer.from(await pdf.arrayBuffer()).toString('latin1');
  assert.match(data,/\(DHL\) Tj/);assert.match(data,/Google Play Store once it is published/);
  assert.equal((data.match(/0\.89 0\.94 1 rg [\d.]+ [\d.]+ 519\.28 [\d.]+ re f/g)||[]).length,5);
  assert.equal((data.match(/1 1 1 rg [\d.]+ [\d.]+ 519\.28 [\d.]+ re f/g)||[]).length,7);
  assert.doesNotMatch(data,/0\.43 0\.64 0\.27 rg /);
  assert.match(data,/\/F3 12 Tf/);
  assert.match(data,/\/Count 1/);
  const manager=Buffer.from(await (await createAccountPdf({...account,role:'manager'},'Example2026!',{name:'Administrator'},'Inventory')).arrayBuffer()).toString('latin1');
  assert.doesNotMatch(manager,/Google Play Store/);
 }finally{delete globalThis.document}
});

test('localized account handovers preserve raw credentials and highlight five complete rows',async()=>{
 const {createAccountPdf}=await import('../web/src/account-pdf.mjs');
 const {tr}=await import('../mobile/localization.js');
 // Mock only Canvas drawing; real visual shaping needs a browser with Arabic fonts.
 const ctx={measureText:s=>({width:Array.from(s).length*6}),scale(){},fillRect(){},fillText(){}};
 globalThis.document={createElement:()=>({getContext:()=>ctx,toDataURL:()=> 'data:image/jpeg;base64,/9j/2Q=='})};
 const hex=s=>Array.from({length:s.length},(_,j)=>s.charCodeAt(j).toString(16).padStart(4,'0')).join('');
 try{
  for(const lang of ['fa','ps']){
   const account={id:42,name:'Sample employee',email:'sample@example.test',role:'employee',active:true,created_at:'2026-12-05T10:00:00Z'};
   const raw=Buffer.from(await (await createAccountPdf(account,'Example2026!',{name:'Administrator'},'Inventory',lang)).arrayBuffer()).toString('latin1');
   assert.match(raw,/\(sample@example\.test\) Tj/);assert.match(raw,/\(Example2026!\) Tj/);
   assert.ok(raw.includes('/ActualText <FEFF'+hex(tr(lang,'Full name'))+'>'));
   assert.ok(raw.includes('/ActualText <FEFF'+hex(tr(lang,'ACCOUNT HANDOVER'))+'>'));
   assert.equal((raw.match(/0\.89 0\.94 1 rg [\d.]+ [\d.]+ 519\.28 [\d.]+ re f/g)||[]).length,5);
   assert.match(raw,/\/Subtype \/Image/);
  }
 }finally{delete globalThis.document}
});
