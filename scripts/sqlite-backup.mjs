import {DatabaseSync,backup} from 'node:sqlite';
import {mkdtemp,readFile,writeFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {seal,openBackup} from '../api/backup-crypto.mjs';
const limit=64*1024*1024;
async function boundedRead(path,max=limit){if((await stat(path)).size>max)throw Error('File exceeds local backup size limit');return readFile(path)}
export async function createBackup(source,destination,passphrase){
 const src=resolve(source),dest=resolve(destination);
 if(src===dest)throw Error('Source and destination must differ');
 const dir=await mkdtemp(join(tmpdir(),'fieldops-backup-'));let db;
 try{
  db=new DatabaseSync(src,{readOnly:true});const snapshot=join(dir,'snapshot.sqlite');await backup(db,snapshot);
  const bytes=await boundedRead(snapshot);const encrypted=seal(bytes,passphrase);
  await writeFile(dest,encrypted,{flag:'wx',mode:0o600});
 }finally{db?.close();await rm(dir,{recursive:true,force:true})}
}
export async function restoreBackup(source,destination,passphrase){
 const src=resolve(source),dest=resolve(destination);
 if(src===dest)throw Error('Source and destination must differ');
 const plain=openBackup(await boundedRead(src,limit+128),passphrase);
 // Validate the authenticated snapshot before creating the requested destination.
 const dir=await mkdtemp(join(tmpdir(),'fieldops-restore-'));let db;
 try{
  const temp=join(dir,'restore.sqlite');await writeFile(temp,plain,{flag:'wx',mode:0o600});
  db=new DatabaseSync(temp,{readOnly:true});const rows=db.prepare('PRAGMA integrity_check').all();
  if(rows.length!==1||rows[0].integrity_check!=='ok')throw Error('SQLite integrity check failed');
  const tables=['users','records','imports','audit','sessions'];
  for(const table of tables)db.prepare('SELECT count(*) FROM '+table).get();
  // Never overwrite an existing database. Restored sessions must not become valid again.
  db.close();db=null;
  const writable=new DatabaseSync(temp);try{writable.exec('DELETE FROM sessions; PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode=DELETE;')}finally{writable.close()}
  await writeFile(dest,await boundedRead(temp),{flag:'wx',mode:0o600});
 }finally{db?.close();await rm(dir,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(fileURLToPath(import.meta.url))){
 try{
  const [action,source,destination]=process.argv.slice(2);
  if(!['backup','restore'].includes(action)||!source||!destination)throw Error('Usage: sqlite-backup.mjs backup|restore SOURCE DESTINATION');
  if(process.env.DATABASE_URL)throw Error('SQLite-only tool: unset DATABASE_URL and specify a local database file');
  const password=process.env.FIELDOPS_BACKUP_PASSPHRASE;
  if(!password||password.length<20)throw Error('Set FIELDOPS_BACKUP_PASSPHRASE securely (20+ characters)');
  await (action==='backup'?createBackup:restoreBackup)(source,destination,password);
  console.log(action==='backup'?'Encrypted backup created.':'Restore verified into a new local database; sessions invalidated.');
 }catch(e){console.error('Backup operation failed:',e.code==='EEXIST'?'Destination already exists.':e.message);process.exitCode=1}
}
