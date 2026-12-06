import * as Print from 'expo-print';
import * as FS from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {Platform} from 'react-native';
import {handoverHtml,handoverFilename} from './handover-template';
const root=()=>FS.cacheDirectory?FS.cacheDirectory+'hpl-private-handover/':null;
let startupCleanup,sequence=0;
export function prepareHandoverCache(){
 if(!startupCleanup)startupCleanup=(async()=>{const dir=root();if(!dir)return;await FS.deleteAsync(dir,{idempotent:true}).catch(()=>{});await FS.makeDirectoryAsync(dir,{intermediates:true})})();
 return startupCleanup;
}
export async function removeHandoverPdf(file){if(file?.uri&&root()&&file.uri.startsWith(root()))await FS.deleteAsync(file.uri,{idempotent:true}).catch(()=>{})}
export async function generateHandoverPdf(input){
 if(Platform.OS==='web'||!root())throw Error('PDF export unavailable');
 await prepareHandoverCache();
 const name=handoverFilename(input.account.id),uri=root()+name+'-'+(++sequence)+'.pdf';
 let source;
 try{const result=await Print.printToFileAsync({html:handoverHtml(input),width:595,height:842,base64:false});const candidate=result.uri;if(typeof candidate!=='string'||!FS.cacheDirectory||!candidate.startsWith(FS.cacheDirectory)||!candidate.toLowerCase().endsWith('.pdf'))throw Error('Invalid generated PDF');source=candidate;await FS.moveAsync({from:source,to:uri});source=null;const info=await FS.getInfoAsync(uri);if(!info.exists||!Number.isSafeInteger(info.size)||info.size<=0)throw Error('Empty generated PDF');return {uri,name}}
 catch(e){if(source)await FS.deleteAsync(source,{idempotent:true}).catch(()=>{});await removeHandoverPdf({uri});throw Error('PDF generation failed')}
}
export async function shareHandoverPdf(file,title){if(!await Sharing.isAvailableAsync())throw Error('PDF sharing unavailable');await Sharing.shareAsync(file.uri,{mimeType:'application/pdf',UTI:'com.adobe.pdf',dialogTitle:title})}
export async function saveHandoverPdf(file){
 if(Platform.OS!=='android')throw Error('Folder saving unavailable');
 const saf=FS.StorageAccessFramework,permission=await saf.requestDirectoryPermissionsAsync();if(!permission.granted)return false;
 let destination;
 try{const encoded=await FS.readAsStringAsync(file.uri,{encoding:FS.EncodingType.Base64});destination=await saf.createFileAsync(permission.directoryUri,file.name,'application/pdf');await FS.writeAsStringAsync(destination,encoded,{encoding:FS.EncodingType.Base64});return true}
 catch(e){if(destination)await FS.deleteAsync(destination,{idempotent:true}).catch(()=>{});throw Error('PDF saving failed')}
}
