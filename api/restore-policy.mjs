import {directDatabaseUrl} from './database-policy.mjs';
export function restoreTarget(value,approval){
 if(approval!=='isolated-empty-database')throw Error('Explicit isolated restore approval required');
 const url=directDatabaseUrl(value),name=decodeURIComponent(url.pathname.slice(1));
 if(!url.hostname.endsWith('.neon.tech')||!/^hpl-restore-[a-z0-9-]{3,50}$/.test(name)||url.hostname.startsWith('ep-divine-dew-bds712qv.'))throw Error('Use a separately provisioned isolated Neon endpoint and hpl-restore-* database');
 return url;
}
