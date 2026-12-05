import {createHash} from 'node:crypto';
const digest=value=>createHash('sha256').update(value).digest('hex');
export function createLimiter({limit,windowMs=900000,maxKeys=10000,clock=Date.now}){
 const entries=new Map();let nextSweep=0;
 return {take(key){
  const now=clock();
  if(now>=nextSweep||entries.size>=maxKeys){for(const [k,v] of entries)if(v.until<=now)entries.delete(k);nextSweep=now+60000}
  let entry=entries.get(key);
  if(!entry||entry.until<=now){if(!entry&&entries.size>=maxKeys)return {ok:false,retryAfter:Math.ceil(windowMs/1000)};entry={count:0,until:now+windowMs};entries.set(key,entry)}
  if(entry.count>=limit)return {ok:false,retryAfter:Math.max(1,Math.ceil((entry.until-now)/1000))};
  entry.count++;return {ok:true};
 },clear(key){entries.delete(key)}};
}
export function originAllowlist(env=process.env){
 const defaults=['http://127.0.0.1:5173','http://localhost:5173','https://ali137-hpl-review.netlify.app','https://hpl-review.onrender.com'];
 const input=env.FIELDOPS_ALLOWED_ORIGINS===undefined?defaults:env.FIELDOPS_ALLOWED_ORIGINS.split(',').map(s=>s.trim()).filter(Boolean);
 return new Set(input.map(value=>{const url=new URL(value);if(!['http:','https:'].includes(url.protocol)||url.origin!==value||url.username||url.password)throw Error('FIELDOPS_ALLOWED_ORIGINS requires exact HTTP(S) origins');return url.origin}));
}
export function apiSecurity(allowed){return (req,res,next)=>{
 res.set({'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY'});res.vary('Origin');
 const origin=req.get('Origin');
 if(origin){if(!allowed.has(origin))return res.status(403).json({error:'Origin not allowed'});res.set({'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Expose-Headers':'X-Export-Count, Content-Disposition, Retry-After','Access-Control-Max-Age':'600'})}
 if(req.method==='OPTIONS')return res.status(204).end();next();
}}
export function authLimiters(){
 const ip=createLimiter({limit:120}),account=createLimiter({limit:8}),password=createLimiter({limit:10});
 const deny=(res,result)=>{res.set('Retry-After',String(result.retryAfter));return res.status(429).json({error:'Too many attempts. Try again later.'})};
 return {login(req,res,next){
  const addr=req.ip||req.socket.remoteAddress||'unknown',email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase().slice(0,254):'invalid';
  const ipResult=ip.take(digest(addr));if(!ipResult.ok)return deny(res,ipResult);
  const key=digest(addr+'\0'+email),result=account.take(key);if(!result.ok)return deny(res,result);
  req.clearLoginLimit=()=>account.clear(key);next();
 },password(req,res,next){
  const key=digest(String(req.user.id)+'\0'+(req.ip||'unknown')),result=password.take(key);if(!result.ok)return deny(res,result);req.clearPasswordLimit=()=>password.clear(key);next();
 }};
}
