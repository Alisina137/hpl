export function isConnectionError(error){return ['CONNECTION_LOST','REQUEST_TIMEOUT','INVALID_RESPONSE'].includes(error?.code)||[502,503,504].includes(error?.status)}
export async function http(url,options={},kind='json',timeout=30000){
 const controller=new AbortController(),external=options.signal;let cancelled=false;
 const cancel=()=>{cancelled=true;controller.abort()};
 if(external?.aborted)cancel();else external?.addEventListener('abort',cancel,{once:true});
 const timer=setTimeout(()=>controller.abort(),timeout);
 try{
  const response=await fetch(url,{...options,signal:controller.signal});
  if(!response.ok){let data;try{data=await response.json()}catch(error){if(controller.signal.aborted)throw error}throw Object.assign(Error(data?.error||'Request failed'),{status:response.status,code:data?.code,latest:data?.latest,retryAfter:response.headers.get('Retry-After'),requestId:response.headers.get('X-Request-ID')})}
  let data;try{data=kind==='blob'?await response.blob():kind==='text'?await response.text():await response.json()}catch(error){if(controller.signal.aborted)throw error;throw Object.assign(Error('Unexpected response from server. Try again.'),{code:'INVALID_RESPONSE'})}
  return {data,headers:response.headers,status:response.status};
 }catch(error){
  if(cancelled)throw Object.assign(Error('Request cancelled'),{code:'REQUEST_CANCELLED'});
  if(controller.signal.aborted)throw Object.assign(Error('Request timed out. Check your connection and retry.'),{code:'REQUEST_TIMEOUT'});
  if(error instanceof TypeError||error?.message==='Network request failed')throw Object.assign(Error('Connection unavailable. Check your network and retry.'),{code:'CONNECTION_LOST'});
  throw error;
 }finally{clearTimeout(timer);external?.removeEventListener('abort',cancel)}
}
