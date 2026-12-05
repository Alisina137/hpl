export const REVIEW_API='https://hpl-review.onrender.com';
export function defaultServer(config,development){return config||(development?'http://10.0.2.2:4000':REVIEW_API)}
export function normalizeEndpoint(value,development){try{const url=new URL(String(value||'').trim());if(url.username||url.password||url.search||url.hash||url.pathname!=='/'||!(url.protocol==='https:'||development&&url.protocol==='http:'))return null;return url.origin}catch{return null}}
