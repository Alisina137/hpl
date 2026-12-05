// Browser-only account handover PDF. No remote document service or credential persistence.
// Native PDF text for printable ASCII; browser-shaped Unicode values rendered as small
// high-resolution image strips with ActualText for readers that support extraction.
const enc=new TextEncoder();
const bytes=value=>typeof value==='string'?enc.encode(value):value;
const join=parts=>{const size=parts.reduce((n,p)=>n+p.length,0),out=new Uint8Array(size);let at=0;for(const p of parts){out.set(p,at);at+=p.length}return out};
const pdfString=value=>'('+String(value).replace(/[\\()]/g,ch=>'\\'+ch)+')';
const ascii=value=>/^[\x20-\x7e]*$/.test(value);
const actualText=value=>'<FEFF'+Array.from({length:value.length},(_,i)=>value.charCodeAt(i).toString(16).padStart(4,'0')).join('')+'>';
const PAGE_W=595.28,PAGE_H=841.89;
const num=n=>Number(n.toFixed(2));
const rgb=hex=>[0,2,4].map(i=>num(parseInt(hex.slice(i,i+2),16)/255)).join(' ');
export const handoverFilename=id=>'fieldops-account-'+String(id).replace(/[^a-zA-Z0-9_-]/g,'_')+'.pdf';
export function handoverRows(account,password,issuer,workspace){
 const created=account.created_at?new Date(/Z$|[+-]\d\d:\d\d$/.test(account.created_at)?account.created_at:account.created_at.replace(' ','T')+'Z'):null;
 const date=created&&!Number.isNaN(created.getTime())?new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Kabul',dateStyle:'medium',timeStyle:'short',hourCycle:'h23'}).format(created)+' (Kabul)':'Not recorded';
 return [
  ['Account ID',String(account.id)],
  ['Full name',account.name],
  ['Email / login',account.email],
  ['Temporary password',password],
  ['Role',({admin:'Administrator',manager:'Manager',employee:'Employee'})[account.role]||account.role],
  ['Workspace',workspace],
  ['Account status',account.active?'Active':'Deactivated'],
  ['Created on',date],
  ['Created by',issuer.name],
  ['First sign-in','Password change required'],
  ['Sign-in field',account.role==='admin'?'Any permitted workspace':workspace]
 ];
}
// Paginated PDF with byte-accurate object offsets; only generated drawing commands
// and escaped literal strings enter streams, not raw user-controlled PDF syntax.
export function encodeHandoverPdf(commands,images=[]){
 const stream=(dict,data)=>join([bytes('<< '+dict+' /Length '+data.length+' >>\nstream\n'),data,bytes('\nendstream')]);
 const pages=Array.isArray(commands[0])?commands:[commands];
 const pageIds=pages.map((_,i)=>i===0?3:8+(i-1)*2),contentIds=pages.map((_,i)=>i===0?7:9+(i-1)*2),imageStart=8+(pages.length-1)*2;
 const resources='/Font << /F1 4 0 R /F2 5 0 R /F3 6 0 R >>'+(images.length?' /XObject << '+images.map((_,i)=>'/Im'+i+' '+(imageStart+i)+' 0 R').join(' ')+' >>':'');
 const page=(i)=>bytes('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+PAGE_W+' '+PAGE_H+'] /Resources << '+resources+' >> /Contents '+contentIds[i]+' 0 R >>');
 const contents=i=>stream('',bytes(pages[i].join('\n')));
 const objects=[
  bytes('<< /Type /Catalog /Pages 2 0 R >>'),
  bytes('<< /Type /Pages /Kids ['+pageIds.map(id=>id+' 0 R').join(' ')+'] /Count '+pages.length+' >>'),
  page(0),
  bytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),
  bytes('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'),
  bytes('<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>'),
  contents(0),
  ...pages.slice(1).flatMap((_,i)=>[page(i+1),contents(i+1)]),
  ...images.map(im=>stream('/Type /XObject /Subtype /Image /Width '+im.width+' /Height '+im.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode',im.data))
 ];
 const parts=[bytes('%PDF-1.7\n'),new Uint8Array([37,226,227,207,211,10])],offsets=[0];let size=parts.reduce((n,p)=>n+p.length,0);
 for(let i=0;i<objects.length;i++){offsets.push(size);const block=join([bytes((i+1)+' 0 obj\n'),objects[i],bytes('\nendobj\n')]);parts.push(block);size+=block.length}
 parts.push(bytes('xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+size+'\n%%EOF\n'));
 return join(parts);
}
function wrap(value,measure,width){
 const text=String(value??'');
 const units=typeof Intl.Segmenter==='function'?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),x=>x.segment):Array.from(text);
 const lines=[];let line='';
 for(const ch of units){if(line&&measure(line+ch)>width){lines.push(line);line=''}line+=ch}
 lines.push(line);return lines;
}
function unicodeImage(value,width,height,fontSize,bold=false){
 const scale=3,canvas=document.createElement('canvas');canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('PDF rendering is unavailable in this browser');
 ctx.scale(scale,scale);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height);
 ctx.font=(bold?'600 ':'400 ')+fontSize+'px Inter, Vazirmatn, "Noto Sans Arabic", Arial, sans-serif';
 ctx.fillStyle='#183b38';ctx.textBaseline='middle';ctx.textAlign='left';ctx.direction=/[\u0600-\u08ff]/u.test(value)?'rtl':'ltr';
 ctx.fillText(value,1,height/2,width-2);
 const raw=atob(canvas.toDataURL('image/jpeg',0.95).split(',')[1]);const data=Uint8Array.from(raw,c=>c.charCodeAt(0));
 return {width:canvas.width,height:canvas.height,data};
}
export async function createAccountPdf(account,password,issuer,workspace){
 if(!account?.id||typeof password!=='string')throw Error('Missing account handover information');
 // Wait briefly for already-configured application fonts; no password is sent to a service.
 if(document.fonts?.ready)await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1200))]);
 let commands=[];const pages=[commands],images=[];
 const rect=(x,y,w,h,color)=>commands.push(rgb(color)+' rg '+[x,PAGE_H-y-h,w,h].map(num).join(' ')+' re f');
 const line=(x,y,w,color)=>commands.push(rgb(color)+' RG 0.6 w '+num(x)+' '+num(PAGE_H-y)+' m '+num(x+w)+' '+num(PAGE_H-y)+' l S');
 const text=(value,x,y,size=11,font='F1',color='183b38')=>commands.push('BT /'+font+' '+size+' Tf '+rgb(color)+' rg 1 0 0 1 '+num(x)+' '+num(PAGE_H-y)+' Tm '+pdfString(value)+' Tj ET');
 const draw=(value,x,y,width,size=11,font='F1')=>{
  if(ascii(value))text(value,x,y,size,font);
  else{const height=size*1.7,im=unicodeImage(value,width,height,size,font==='F2'),index=images.push(im)-1;commands.push('/Span << /ActualText '+actualText(value)+' >> BDC q '+num(width)+' 0 0 '+num(height)+' '+num(x)+' '+num(PAGE_H-y-size*.45)+' cm /Im'+index+' Do Q EMC')}
 };
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)throw Error('PDF rendering is unavailable in this browser');
 // Bound all values by the actual API validation limits. Fit table on A4 by wrapping
 // graphemes rather than trimming data (including the temporary password).
 const rows=handoverRows(account,password,issuer,workspace).map(([label,value])=>{
  const size=11,secret=label==='Temporary password',font=secret?'F3':'F1';
  ctx.font=size+'px Inter, Vazirmatn, "Noto Sans Arabic", Arial, sans-serif';
  const measure=str=>ascii(str)?str.length*size*(secret ? 0.6 : 0.96):ctx.measureText(str).width*1.12;
  const lines=wrap(value,measure,332);
  return {label,lines,font,height:Math.max(31,lines.length*17+12)};
 });
 const x=38,tableWidth=PAGE_W-76,labelWidth=154;let y=165;
 const header=(table=true)=>{
  rect(0,0,PAGE_W,118,'12383a');rect(38,28,34,34,'bce46e');text('F',49,52,23,'F2','12383a');
  text('FIELDOPS SUITE',84,43,19,'F2','ffffff');text('OPERATIONS MANAGEMENT',84,61,9,'F2','c8e0d5');
  text('ACCOUNT HANDOVER',38,96,16,'F2','ffffff');
  text('CONFIDENTIAL - LOGIN CREDENTIALS',38,145,10,'F2','a24f26');
  y=165;
  if(table){rect(x,y,tableWidth,26,'e4f0e9');text('ACCOUNT INFORMATION',x+11,y+17,10,'F2');text('DETAILS',x+labelWidth+11,y+17,10,'F2');y+=26}
 };
 const footer=()=>{line(x,PAGE_H-42,tableWidth,'dce8e3');text('FieldOps Suite  |  Confidential account handover',x,PAGE_H-25,9,'F1','64787c');text('Page '+pages.length,PAGE_W-80,PAGE_H-25,9,'F1','64787c')};
 const nextPage=table=>{footer();commands=[];pages.push(commands);header(table)};
 header();
 for(const row of rows){
  if(y+row.height>PAGE_H-56)nextPage(true);
  rect(x,y,labelWidth,row.height,'f2f6f4');text(row.label,x+11,y+19,10,'F2');
  row.lines.forEach((value,i)=>draw(value,x+labelWidth+11,y+19+i*17,tableWidth-labelWidth-22,11,row.font));
  line(x,y+row.height,tableWidth,'dce8e3');y+=row.height;
 }
 y+=25;if(y+90>PAGE_H-56)nextPage(false);
 text('FIRST SIGN-IN',x,y,11,'F2','145c54');
 text('1. Open the FieldOps Suite web or mobile application.',x,y+19);
 text('2. Select your assigned workspace and enter the email and temporary password.',x,y+36,10);
 text('3. Replace the temporary password when prompted before accessing records.',x,y+53,10);
 text('Share this file privately. Delete it once the password has been changed.',x,y+77,10,'F2','a24f26');
 footer();
 return new Blob([encodeHandoverPdf(pages,images)],{type:'application/pdf'});
}
export function downloadHandover(url,name){
 const a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
}
