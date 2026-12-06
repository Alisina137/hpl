import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),mobile=fileURLToPath(new URL('../mobile/',import.meta.url)),cli=process.env.npm_execpath;
if(!cli){console.error('Run through npm run maintenance:dependencies');process.exit(1)}
let blocked=false;
for(const [scope,cwd] of [['root',root],['mobile',mobile]]){
 const result=spawnSync(process.execPath,[cli,'audit','--json','--audit-level=high'],{cwd,encoding:'utf8',timeout:120000,maxBuffer:16*1024*1024,windowsHide:true});
 let data;try{data=JSON.parse(result.stdout||'')}catch{}
 const counts=data?.metadata?.vulnerabilities;
 if(result.error||!counts||!['info','low','moderate','high','critical','total'].every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0)){console.error(scope+': advisory scan unavailable; do not treat as clean');blocked=true;continue}
 const report=Object.fromEntries(['info','low','moderate','high','critical','total'].map(k=>[k,counts[k]]));
 console.log(JSON.stringify({scope,...report}));
 if(counts.high+counts.critical>0||result.status!==0)blocked=true;
}
if(blocked){console.error('Dependency audit requires review. Do not run automatic force upgrades or bypass native release policy.');process.exitCode=1}
