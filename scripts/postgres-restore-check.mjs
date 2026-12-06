// Restore only an independently encrypted HPL backup into a deliberately empty,
// isolated Neon branch database. Never clean, create, replace, or restore live data.
import {readFile,stat,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {rootCertificates} from 'node:tls';
import {spawnSync} from 'node:child_process';
import {openBackup} from '../api/backup-crypto.mjs';
import {backupFailure} from '../api/backup-diagnostics.mjs';
import {dumpEnvironment} from '../api/database-policy.mjs';
import {restoreTarget} from '../api/restore-policy.mjs';
const limit=64*1024*1024;
let dir;
try{
 const file=process.argv[2],target=restoreTarget(process.env.HPL_RESTORE_DATABASE_URL,process.env.HPL_RESTORE_APPROVED);
 if(!file?.endsWith('.fieldops')||(await stat(file)).size>limit+128)throw Error('Select a valid encrypted HPL backup');
 const bytes=openBackup(await readFile(file),process.env.FIELDOPS_BACKUP_PASSPHRASE);
 if(!bytes.subarray(0,5).equals(Buffer.from('PGDMP')))throw Error('Invalid PostgreSQL archive');
 dir=await mkdtemp(join(tmpdir(),'hpl-restore-ca-'));const ca=join(dir,'ca.pem');await writeFile(ca,rootCertificates.join('\n')+'\n',{flag:'wx',mode:0o600});
 const env={...dumpEnvironment(target.toString()),PGSSLROOTCERT:ca,PGCONNECT_TIMEOUT:'60'};delete env.HPL_RESTORE_DATABASE_URL;delete env.HPL_RESTORE_APPROVED;
 const invoke=(program,args,input)=>{const r=spawnSync(program,args,{env,input,maxBuffer:limit,timeout:600000,windowsHide:true});if(r.error||r.status!==0)throw Error(backupFailure(program,r));return r.stdout.toString().trim()};
 const sql=query=>invoke('psql',['-X','-A','-t','--no-password','-v','ON_ERROR_STOP=1','-c',query]);
 const empty=sql("SELECT CASE WHEN current_database() LIKE 'hpl-restore-%' AND NOT EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT IN ('pg_catalog','information_schema') AND n.nspname NOT LIKE 'pg_%' AND c.relkind IN ('r','p','v','m','f','S')) THEN 'empty' ELSE 'blocked' END");
 if(empty!=='empty')throw Error('Restore target is not empty; no changes made');
 const toc=invoke('pg_restore',['--list'],bytes);
 if(!toc.includes('schema_migrations')||!toc.includes('TABLE DATA public users')||/TABLE DATA public (sessions|mobile_push_devices)\s/.test(toc))throw Error('Archive is missing required HPL data or contains excluded session/push data');
 invoke('pg_restore',['--dbname='+env.PGDATABASE,'--no-owner','--no-acl','--no-password','--exit-on-error','--single-transaction'],bytes);
 const result=JSON.parse(sql("SELECT json_build_object('schema_version',(SELECT max(version) FROM schema_migrations),'ledger_count',(SELECT count(*) FROM schema_migrations),'users',(SELECT count(*) FROM users),'records',(SELECT count(*) FROM records),'audit_events',(SELECT count(*) FROM audit),'attachments',(SELECT count(*) FROM record_attachments),'sessions',(SELECT count(*) FROM sessions),'push_devices',(SELECT count(*) FROM mobile_push_devices),'orphan_assignments',(SELECT count(*) FROM records r LEFT JOIN users u ON r.assigned_to=u.id WHERE r.assigned_to IS NOT NULL AND u.id IS NULL),'orphan_attachments',(SELECT count(*) FROM record_attachments a LEFT JOIN records r ON a.record_id=r.id WHERE r.id IS NULL))"));
 if(![10,11].includes(Number(result.schema_version))||Number(result.ledger_count)!==Number(result.schema_version)||['sessions','push_devices','orphan_assignments','orphan_attachments'].some(k=>Number(result[k])!==0))throw Error('Restored archive did not pass integrity checks; isolate and investigate');
 console.log(JSON.stringify({restored:true,isolated:true,counts:result,manualEvidenceRequired:true},null,2));
}catch(error){console.error('Restore check failed:',error.message?.startsWith('pg_')||error.message?.startsWith('psql')?error.message:'Check encrypted archive, isolated empty target, approval and integrity. No automatic cleanup.');process.exitCode=1}
finally{if(dir)await rm(dir,{recursive:true,force:true,maxRetries:3,retryDelay:100})}
