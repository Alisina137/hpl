import {spawnSync} from 'node:child_process';
import {readFile,writeFile,stat,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rootCertificates} from 'node:tls';
import {backupFailure} from '../api/backup-diagnostics.mjs';
import {seal,openBackup} from '../api/backup-crypto.mjs';
import {dumpEnvironment} from '../api/database-policy.mjs';
const limit=64*1024*1024;
function invoke(program,args,options={}){
 const result=spawnSync(program,args,{encoding:null,maxBuffer:limit,timeout:600000,windowsHide:true,...options});
 if(result.error||result.status!==0)throw Error(backupFailure(program,result));
 return result.stdout;
}
function validate(bytes){
 if(!bytes.subarray(0,5).equals(Buffer.from('PGDMP')))throw Error('Not a PostgreSQL custom-format backup');
 const toc=invoke('pg_restore',['--list'],{input:bytes});
 if(!toc.length)throw Error('Backup archive table of contents is empty');
}
try{
 const [action,dest]=process.argv.slice(2),password=process.env.FIELDOPS_BACKUP_PASSPHRASE;
 if(!['backup','verify'].includes(action)||!dest||!dest.endsWith('.fieldops'))throw Error('Usage: postgres-backup.mjs backup|verify PATH.fieldops');
 if(!password||password.length<20)throw Error('Set FIELDOPS_BACKUP_PASSPHRASE securely (20+ characters)');
 if(action==='backup'){
  const env=dumpEnvironment(process.env.DATABASE_URL);
  // Use stdout only; never write an unencrypted dump to disk. Do not restore
  // old login sessions or push registrations into another environment.
  // libpq verify-full otherwise expects a local root.crt, often absent on Windows.
  // Supply Node's bundled public CA roots; no private data or dump written to temp.
  const dir=await mkdtemp(join(tmpdir(),'hpl-pg-ca-'));let bytes;
  try{
   const ca=join(dir,'trusted-roots.pem');await writeFile(ca,rootCertificates.join('\n')+'\n',{flag:'wx',mode:0o600});
   bytes=invoke('pg_dump',['--format=custom','--no-owner','--no-acl','--no-password','--exclude-table-data=public.sessions','--exclude-table-data=public.mobile_push_devices'],{env:{...env,PGSSLROOTCERT:ca}});
  }finally{await rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
  validate(bytes);
  await writeFile(dest,seal(bytes,password),{flag:'wx',mode:0o600});
  console.log('Encrypted PostgreSQL backup created; sessions and push registrations excluded.');
 }else{
  if((await stat(dest)).size>limit+128)throw Error('Backup exceeds 64 MiB local tool limit');
  validate(openBackup(await readFile(dest),password));console.log('Backup authenticated; PostgreSQL archive listing verified. Full restore drill still required.');
 }
}catch(error){console.error('Backup operation failed:',error.code==='EEXIST'?'Destination already exists.':error.message);process.exitCode=1}
