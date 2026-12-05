import {tr,language,isRTL,formatKabul} from '../../mobile/localization.js';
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
export const HANDOVER_APP_NAME='DHL';
export const isHighlightedField=label=>['Full name','Email / login','Temporary password','Workspace','Sign-in field'].includes(label);
export function handoverInstructions(role){
 return role==='employee'?[
  '1. Download DHL from the Google Play Store once it is published.',
  'Until the store release, obtain the Android installation file from your administrator.',
  '2. Open the app and select your assigned sign-in field.',
  '3. Enter your email and temporary password, then change your password.'
 ]:[
  '1. Open the web application provided by your administrator.',
  '2. Select your assigned sign-in field and enter your email and temporary password.',
  '3. Replace the temporary password when prompted before accessing records.'
 ];
}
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
function wrapWords(value,measure,width){
 const lines=[];let current='';
 for(const word of String(value).split(/\s+/u)){
  const next=current?current+' '+word:word;
  if(current&&measure(next)>width){lines.push(current);current=''}
  if(measure(word)>width){const pieces=wrap(word,measure,width);lines.push(...pieces.slice(0,-1));current=pieces.at(-1)}
  else current=current?current+' '+word:word;
 }
 if(current)lines.push(current);return lines;
}
function unicodeImage(value,width,height,fontSize,bold=false,background='#ffffff',color='#183b38',align='left',direction){
 const scale=3,canvas=document.createElement('canvas');canvas.width=Math.ceil(width*scale);canvas.height=Math.ceil(height*scale);
 const ctx=canvas.getContext('2d');if(!ctx)throw Error('PDF rendering is unavailable in this browser');
 ctx.scale(scale,scale);ctx.fillStyle=background;ctx.fillRect(0,0,width,height);
 ctx.font=(bold?'600 ':'400 ')+fontSize+'px Inter, Vazirmatn, "Noto Sans Arabic", Arial, sans-serif';
 ctx.fillStyle=color;ctx.textBaseline='middle';ctx.textAlign=align;ctx.direction=direction||(/[\u0600-\u08ff]/u.test(value)?'rtl':'ltr');
 ctx.fillText(value,align==='right'?width-1:1,height/2,width-2);
 const raw=atob(canvas.toDataURL('image/jpeg',0.95).split(',')[1]);const data=Uint8Array.from(raw,c=>c.charCodeAt(0));
 return {width:canvas.width,height:canvas.height,data};
}
export async function createAccountPdf(account,password,issuer,workspace,locale='en'){
 const lang=language(locale),rtl=isRTL(lang),tt=value=>tr(lang,value);
 if(!account?.id||typeof password!=='string')throw Error('Missing account handover information');
 // Wait briefly for already-configured application fonts; no password is sent to a service.
 if(document.fonts?.ready)await Promise.race([document.fonts.ready,new Promise(resolve=>setTimeout(resolve,1200))]);
 let commands=[];const pages=[commands],images=[];
 const rect=(x,y,w,h,color)=>commands.push(rgb(color)+' rg '+[x,PAGE_H-y-h,w,h].map(num).join(' ')+' re f');
 const line=(x,y,w,color)=>commands.push(rgb(color)+' RG 0.6 w '+num(x)+' '+num(PAGE_H-y)+' m '+num(x+w)+' '+num(PAGE_H-y)+' l S');
 const text=(value,x,y,size=11,font='F1',color='183b38')=>commands.push('BT /'+font+' '+size+' Tf '+rgb(color)+' rg 1 0 0 1 '+num(x)+' '+num(PAGE_H-y)+' Tm '+pdfString(value)+' Tj ET');
 const draw=(value,x,y,width,size=11,font='F1',background='#ffffff',bold=false,color='183b38',align='left',direction)=>{
  if(ascii(value))text(value,align==='right'?Math.max(x,x+width-value.length*size*.6):x,y,size,font,color);
  else{const height=size*1.55,im=unicodeImage(value,width,height,size,bold||font==='F2',background,'#'+color,align,direction),index=images.push(im)-1;commands.push('/Span << /ActualText '+actualText(value)+' >> BDC q '+num(width)+' 0 0 '+num(height)+' '+num(x)+' '+num(PAGE_H-y-size*.45)+' cm /Im'+index+' Do Q EMC')}
 };
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 if(!ctx)throw Error('PDF rendering is unavailable in this browser');
 // Bound all values by the actual API validation limits. Fit table on A4 by wrapping
 // graphemes rather than trimming data (including the temporary password).
 const rows=handoverRows(account,password,issuer,workspace).map(([label,value])=>{
  const highlighted=isHighlightedField(label),size=highlighted?12:11,secret=label==='Temporary password',font=secret?'F3':highlighted?'F2':'F1';
  ctx.font=(highlighted?'600 ':'400 ')+size+'px Inter, Vazirmatn, "Noto Sans Arabic", Arial, sans-serif';
  const measure=str=>ascii(str)?str.length*size*(secret ? 0.6 : 0.96):ctx.measureText(str).width*1.12;
  const display=rtl?(['Role','Workspace','Account status','First sign-in','Sign-in field'].includes(label)?tt(value):label==='Created on'?formatKabul(lang,account.created_at)+' ('+tt('Kabul')+')':value):value;
  const lines=rtl&&!secret&&label!=='Email / login'&&label!=='Account ID'?wrapWords(display,measure,332):wrap(display,measure,332);
  ctx.font='600 10px Inter, Vazirmatn, "Noto Sans Arabic", Arial, sans-serif';
  const labelLines=rtl?wrapWords(tt(label),str=>ctx.measureText(str).width*1.12,132):[label];
  return {label,lines,labelLines,font,size,highlighted,secret,height:Math.max(highlighted?35:29,Math.max(lines.length,labelLines.length)*(rtl?19:17)+12)};
 });
 const x=38,tableWidth=PAGE_W-76,labelWidth=154;let y=165;
 const labelX=rtl?x+tableWidth-labelWidth+11:x+11,valueX=rtl?x+11:x+labelWidth+11;
 const localText=(value,x,y,width,size=11,font='F2',color='183b38',background='ffffff')=>draw(tt(value),x,y,width,size,font,'#'+background,font==='F2',color,rtl?'right':'left');
 const header=(table=true)=>{
  rect(0,0,PAGE_W,118,'12383a');
  // Original provisional app mark: a teal tile and three ascending white/lime bars.
  // Not the official DHL logistics company logo.
  rect(38,24,44,44,'26776c');
  rect(47,45,6,14,'d9f4b5');rect(57,37,6,22,'d9f4b5');rect(67,29,6,30,'bce46e');
  text(HANDOVER_APP_NAME,94,45,24,'F2','ffffff');localText('OPERATIONS MANAGEMENT',94,63,230,9,'F2','c8e0d5','12383a');
  localText('ACCOUNT HANDOVER',38,96,tableWidth,16,'F2','ffffff','12383a');
  localText('CONFIDENTIAL - LOGIN CREDENTIALS',38,145,tableWidth,10,'F2','a24f26');
  y=165;
  if(table){rect(x,y,tableWidth,26,'ffffff');localText('ACCOUNT INFORMATION',labelX,y+17,labelWidth-22,10,'F2');localText('DETAILS',valueX,y+17,tableWidth-labelWidth-22,10,'F2');y+=26}
 };
 const footer=()=>{line(x,PAGE_H-42,tableWidth,'dce8e3');if(rtl){draw(HANDOVER_APP_NAME+'  |  '+tt('Confidential account handover'),x+75,PAGE_H-25,tableWidth-75,9,'F1','#ffffff',false,'64787c','right');draw(tt('Page')+' '+pages.length,x,PAGE_H-25,70,9,'F1','#ffffff',false,'64787c','left')}else{text(HANDOVER_APP_NAME+'  |  Confidential account handover',x,PAGE_H-25,9,'F1','64787c');text('Page '+pages.length,PAGE_W-80,PAGE_H-25,9,'F1','64787c')}};
 const nextPage=table=>{footer();commands=[];pages.push(commands);header(table)};
 header();
 for(const row of rows){
  if(y+row.height>PAGE_H-56)nextPage(true);
  const bg=row.highlighted?'e3f0ff':'ffffff';
  rect(x,y,tableWidth,row.height,bg);
  row.labelLines.forEach((label,i)=>draw(label,labelX,y+19+i*(rtl?19:17),labelWidth-22,10,'F2','#'+bg,true,row.highlighted?'174a80':'183b38',rtl?'right':'left'));
  row.lines.forEach((value,i)=>draw(value,valueX,y+19+i*(rtl?19:17),tableWidth-labelWidth-22,row.size,row.font,'#'+bg,row.highlighted,'183b38',rtl&&!row.secret&&!ascii(value)?'right':'left',row.secret||row.label==='Email / login'?'ltr':undefined));
  line(x,y+row.height,tableWidth,'dce8e3');y+=row.height;
 }
 ctx.font='400 10px Inter, Vazirmatn, "Noto Sans Arabic", Arial, sans-serif';
 const instructions=handoverInstructions(account.role).flatMap(value=>rtl?wrapWords(tt(value),s=>ctx.measureText(s).width*1.12,tableWidth-24):[value]),lineHeight=rtl?19:17,boxHeight=40+instructions.length*lineHeight;
 y+=19;if(y+boxHeight+20>PAGE_H-56)nextPage(false);
 rect(x,y,tableWidth,boxHeight,'f2f6f4');
 localText('FIRST SIGN-IN',x+12,y+17,tableWidth-24,11,'F2','145c54','f2f6f4');
 instructions.forEach((value,i)=>draw(value,x+12,y+36+i*lineHeight,tableWidth-24,10,'F1','#f2f6f4',false,'183b38',rtl?'right':'left'));
 y+=boxHeight+15;
 localText('Share this file privately. Delete it once the password has been changed.',x,y,tableWidth,10,'F2','a24f26');
 footer();
 return new Blob([encodeHandoverPdf(pages,images)],{type:'application/pdf'});
}
export function downloadHandover(url,name){
 const a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
}
