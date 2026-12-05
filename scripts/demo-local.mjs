import {spawn} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {once} from 'node:events';
import {createServer} from 'node:net';
const dir=resolve('api/data/portfolio-demo');mkdirSync(dir,{recursive:true});
const env={...process.env,NODE_ENV:'development',SEED_DEMO:'true',DEMO_PASSWORD:'DemoPass2026!',DB_PATH:resolve(dir,'demo.sqlite'),PORT:'4000',FIELDOPS_API_PROXY:'http://127.0.0.1:4000'};
delete env.DATABASE_URL;delete env.VITE_API_URL;delete env.FIELDOPS_REAL_PG_TEST_URL;delete env.FIELDOPS_ALLOWED_ORIGINS;delete env.FIELDOPS_REPORT_RETENTION_DAYS;
const children=[];let stopping=false;
function stop(code=0){if(stopping)return;stopping=true;for(const child of children)if(child.exitCode===null)child.kill();process.exitCode=code}
function start(args){const child=spawn(process.execPath,args,{env,stdio:'inherit'});children.push(child);child.on('error',()=>stop(1));child.on('exit',code=>stop(code||0));return child}
for(const port of [4000,5173]){
 const listener=createServer();
 try{await new Promise((ok,fail)=>{listener.once('error',fail);listener.listen(port,'127.0.0.1',ok)})}catch{console.error('Port '+port+' is occupied. Stop the previous local service and retry.');process.exit(1)}
 await new Promise(ok=>listener.close(ok));
}
process.on('SIGINT',()=>stop());process.on('SIGTERM',()=>stop());
console.log('Isolated demo: api/data/portfolio-demo/demo.sqlite; hosted database is not used.');
console.log('Web: http://127.0.0.1:5173 | API: http://127.0.0.1:4000');
const api=start(['api/server.mjs']);
let ready=false;for(let j=0;j<150&&!stopping;j++){try{if((await fetch('http://127.0.0.1:4000/api/health')).ok){ready=true;break}}catch{}await new Promise(r=>setTimeout(r,100))}
if(!ready)stop(1);else start(['node_modules/vite/bin/vite.js','--config','web/vite.config.js']);
