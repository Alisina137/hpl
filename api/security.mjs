import {createHash} from 'node:crypto';
const digest=value=>createHash('sha256').update(value).digest('hex');
// bcrypt uses at most 72 UTF-8 bytes. Reject overlong credentials before
// verification as well as creation; otherwise suffixes may be silently ignored.
export function passwordWithinBcryptLimit(value){return typeof value==='string'&&Buffer.byteLength(value,'utf8')<=72}
export function validPassword(value,minLength=10){return passwordWithinBcryptLimit(value)&&value.length>=minLength}
export function validateDatabaseEnvironment(env=process.env){
 if(env.NODE_ENV!=='production')return;
 if(env.SEED_DEMO==='true')throw Error('Demo seeding is forbidden in production');
 if(!env.DATABASE_URL)throw Error('Production requires a PostgreSQL DATABASE_URL');
 let url;try{url=new URL(env.DATABASE_URL)}catch{throw Error('Production requires a valid PostgreSQL DATABASE_URL')}
 if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname)throw Error('Production requires a real PostgreSQL DATABASE_URL');
 if(env.HPL_DEPLOYMENT_TIER==='production'){
  if(!env.FIELDOPS_ALLOWED_ORIGINS||!env.FIELDOPS_ALLOWED_ORIGINS.split(',').every(v=>/^https:\/\//.test(v.trim())))throw Error('Production target requires explicit HTTPS origins');
  if(sessionLifetimeMs('admin',env)>24*3600000)throw Error('Production administrator sessions must be at most 24 hours');
 }
}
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
 if(origin){if(!allowed.has(origin))return res.status(403).json({error:'Origin not allowed'});res.set({'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'GET,POST,PATCH,DELETE,OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Access-Control-Expose-Headers':'X-Export-Count, Content-Disposition, Retry-After, X-Request-ID','Access-Control-Max-Age':'600'})}
 if(req.method==='OPTIONS')return res.status(204).end();next();
}}
export function authLimiters({clock=Date.now}={}){
 const ip=createLimiter({limit:120,clock}),account=createLimiter({limit:8,clock}),accountAcrossIps=createLimiter({limit:30,clock}),password=createLimiter({limit:10,clock});
 const deny=(res,result)=>{res.set('Retry-After',String(result.retryAfter));return res.status(429).json({error:'Too many attempts. Try again later.'})};
 return {login(req,res,next){
  const addr=req.ip||req.socket.remoteAddress||'unknown',email=typeof req.body?.email==='string'?req.body.email.trim().toLowerCase().slice(0,254):'invalid';
  const ipResult=ip.take(digest(addr));if(!ipResult.ok)return deny(res,ipResult);
  const key=digest(addr+'\0'+email),result=account.take(key);if(!result.ok)return deny(res,result);
  const identity=digest(email),across=accountAcrossIps.take(identity);if(!across.ok)return deny(res,across);
  req.clearLoginLimit=()=>{account.clear(key);accountAcrossIps.clear(identity)};next();
 },password(req,res,next){
  const key=digest(String(req.user.id)),result=password.take(key);if(!result.ok)return deny(res,result);req.clearPasswordLimit=()=>password.clear(key);next();
 }};
}

// New sessions only; shortening a policy never silently revokes an existing login.
export function sessionLifetimeMs(role,env=process.env){
 const raw=role==='admin'?env.HPL_ADMIN_SESSION_HOURS??'168':env.HPL_STAFF_SESSION_HOURS??'168';
 if(!/^[0-9]{1,3}$/.test(String(raw))||Number(raw)<1||Number(raw)>168)throw Error('Session lifetime must be 1–168 hours');
 return Number(raw)*3600000;
}
export function accountWriteLimiter({clock=Date.now}={}){
 const limit=createLimiter({limit:30,windowMs:900000,clock});
 return (req,res,next)=>{const result=limit.take(String(req.user.id));if(!result.ok){res.set('Retry-After',String(result.retryAfter));return res.status(429).json({error:'Too many attempts. Try again later.'})}next()};
}
