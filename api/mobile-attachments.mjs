import {createHash,randomUUID} from 'node:crypto';
export const maxAttachmentBytes=2*1024*1024, maxAttachmentsPerRecord=5, maxAttachmentStorage=100*1024*1024;
const maxEncoded=Math.ceil(maxAttachmentBytes/3)*4;
const types=Object.freeze({'image/jpeg':'.jpg','image/png':'.png','application/pdf':'.pdf'});
const error=(message,status=400)=>Object.assign(Error(message),{httpStatus:status});
export function attachmentAccess(user,row,write=false){if(!row)return false;if(user.role!=='admin'&&user.module!==row.module)return false;if(user.role==='employee'&&(row.archived_at||String(row.assigned_to)!==String(user.id)))return false;return !write||!row.archived_at}
export function canRemoveAttachment(user,row,file){return attachmentAccess(user,row,true)&&(user.role!=='employee'||String(file.uploader_id)===String(user.id))}
export function validAttachmentId(value){return typeof value==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(value)}
// Bounded structural checks, not malware scanning or a full image/PDF decoder.
export const maxImagePixels=24_000_000,maxImageEdge=8192;
function dimensions(w,h){return w>0&&h>0&&w<=maxImageEdge&&h<=maxImageEdge&&w*h<=maxImagePixels}
function pngValid(b){
 if(b.length<45||!b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return false;
 let p=8,header=false,data=false;
 while(p+12<=b.length){
  const n=b.readUInt32BE(p),tag=b.toString('ascii',p+4,p+8),end=p+12+n;
  if(end>b.length||!(/^[A-Za-z]{4}$/).test(tag))return false;
  if(!header){if(tag!=='IHDR'||n!==13||!dimensions(b.readUInt32BE(p+8),b.readUInt32BE(p+12)))return false;header=true}
  else if(tag==='IHDR')return false;
  if(tag==='IDAT'&&n>0)data=true;
  if(tag==='IEND')return n===0&&data&&end===b.length;
  p=end;
 }
 return false;
}
function jpegValid(b){
 if(b.length<12||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)return false;
 let p=2,frame=false;
 while(p<b.length-2){
  if(b[p++]!==255)return false;
  while(p<b.length&&b[p]===255)p++;
  const marker=b[p++];
  if(marker===0xd9||marker===0xd8||marker===0||marker>=0xd0&&marker<=0xd7)return false;
  if(marker===1)continue;
  if(p+2>b.length)return false;
  const n=b.readUInt16BE(p);if(n<2||p+n>b.length-2)return false;
  if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
   if(n<8||!dimensions(b.readUInt16BE(p+5),b.readUInt16BE(p+3)))return false;frame=true;
  }
  if(marker===0xda)return frame&&n>=6&&p+n<b.length-2;
  p+=n;
 }
 return false;
}
export function detectType(b){
 if(b.length>=12&&/^%PDF-(?:1\\.[0-7]|2\\.0)(?:\\r|\\n)/.test(b.subarray(0,12).toString('latin1'))&&/%%EOF[\\x00\\x09\\x0a\\x0c\\x0d\\x20]*$/.test(b.subarray(Math.max(0,b.length-1024)).toString('latin1')))return 'application/pdf';
 if(jpegValid(b))return 'image/jpeg';
 if(pngValid(b))return 'image/png';
 return null;
}
function decodeContent(content){
 if(typeof content!=='string'||!content.length||content.length>maxEncoded||content.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(content))return null;
 const b=Buffer.from(content,'base64');return b.length&&b.length<=maxAttachmentBytes&&b.toString('base64')===content?b:null;
}
export function validateAttachment(input){
 const {name,content}=input||{};
 if(typeof name!=='string'||name.length>512)throw error('Invalid attachment or file exceeds 2 MB');
 const b=decodeContent(content);
 if(!b)throw error('Invalid attachment or file exceeds 2 MB');
 const mime=detectType(b);if(!mime)throw error('Only JPEG, PNG and PDF attachments are accepted');
 let base=name.normalize('NFKC').replace(/[\\\\/\\u0000-\\u001f\\u007f-\\u009f\\u061c\\u200e\\u200f\\u202a-\\u202e\\u2066-\\u2069]/g,'_').replace(/\\.[^.]*$/,'').trim().replace(/^\\.+|[. ]+$/g,'').slice(0,80);
 if(!base)base='attachment';
 return {id:randomUUID(),name:base+types[mime],mime,bytes:b.length,digest:createHash('sha256').update(b).digest('hex'),content};
}
// Fail closed for damaged stored bytes. No raw content is included in errors.
export function verifyStoredAttachment(row){
 const b=decodeContent(row?.content_base64);
 if(!b||b.length!==Number(row.byte_size)||detectType(b)!==row.mime||createHash('sha256').update(b).digest('hex')!==row.digest)throw error('Attachment integrity check failed',409);
 return row.content_base64;
}
export function publicAttachment(row){return {id:row.id,name:row.file_name,mime:row.mime,bytes:Number(row.byte_size),uploader_id:Number(row.uploader_id),created_at:Number(row.created_at)}}
export function scanValue(raw){if(typeof raw!=='string')throw error('Invalid scan value');const value=raw.normalize('NFKC').trim();if(!value||value.length>160||/[\u0000-\u001f\u007f]/.test(value)||/^[a-z][a-z0-9+.-]*:\/\//i.test(value))throw error('Scan a record ID or serial, not a web link');return value}
export function matchScan(rows,code,module){const matches=rows.filter(r=>String(r.external_key)===code||module==='inventory'&&String((typeof r.payload==='string'?JSON.parse(r.payload):r.payload||{}).serial||'').trim().toLowerCase()===code.toLowerCase());return matches.map(r=>({id:Number(r.id),module:r.module,external_key:r.external_key,name:r.name,status:r.status}))}
