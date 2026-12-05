const DAY=86400000;
export function retentionDays(env=process.env){
 const value=env.FIELDOPS_REPORT_RETENTION_DAYS??(env.NODE_ENV==='production'?'30':'0');
 if(!/^\d{1,4}$/.test(String(value))||Number(value)>3650)throw Error('FIELDOPS_REPORT_RETENTION_DAYS must be an integer from 0 to 3650');
 return Number(value);
}
export function reportExpired(createdAt,days,now=Date.now()){
 if(!days)return false;
 let value=String(createdAt??'');if(!/(?:Z|[+-]\d\d:\d\d)$/i.test(value))value=value.replace(' ','T')+'Z';
 const created=Date.parse(value);
 return !Number.isFinite(created)||created<=now-days*DAY;
}
