// Bounded per-process admission for expensive reads, independent of write transactions.
export const scanBatchSize=256,scanLimit=20000;
const bad=(message,httpStatus)=>Object.assign(Error(message),{httpStatus});
export function createReadBudget(limit=4){if(!Number.isSafeInteger(limit)||limit<1)throw Error('Invalid read budget');let active=0,rejected=0,peak=0;return {enter(){if(active>=limit){rejected++;return null}active++;peak=Math.max(peak,active);let done=false;return ()=>{if(!done){done=true;active--}}},snapshot:()=>({limit,active,peak,rejected})}}
export function expensiveRead(path,method){if(method!=='GET')return false;const parts=String(path).split('/').filter(Boolean);return parts[0]==='api'&&(parts[1]==='mobile-dashboard'||parts[1]==='overview'||['analytics','dashboard','dashboard-records','mobile-records','mobile-calendar','summary'].includes(parts[2]))}
export async function scanPage(fetchBatch,filter,offset,{batchSize=scanBatchSize,limit=scanLimit,pageSize=20,aborted=()=>false}={}){
 let scanned=0,total=0;const records=[];
 for(;;){
  if(aborted())throw bad('Request cancelled',499);
  const size=Math.min(batchSize,limit+1-scanned),batch=await fetchBatch(size,scanned);
  if(aborted())throw bad('Request cancelled',499);
  if(batch.length>size||scanned+batch.length>limit)throw bad('Search scope exceeds 20,000 records. Narrow your filters.',413);
  for(const row of filter(batch)){if(total>=offset&&records.length<pageSize)records.push(row);total++}
  scanned+=batch.length;if(batch.length<size)break;
 }
 return {total,records};
}
