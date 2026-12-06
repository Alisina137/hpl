import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {directDatabaseUrl,pendingMigrations,schemaVersion} from './database-policy.mjs';
const url=directDatabaseUrl(process.env.DATABASE_URL);
const pool=new pg.Pool({connectionString:url.toString(),max:1,connectionTimeoutMillis:10000});
try{
 const client=await pool.connect();
 try{
  await client.query('SELECT pg_advisory_lock(61710715)');
  try{
   const exists=await client.query("SELECT to_regclass('public.schema_migrations') AS ledger");
   const versions=async()=> (await client.query('SELECT version FROM public.schema_migrations ORDER BY version')).rows.map(r=>r.version);
   const before=exists.rows[0].ledger?await versions():[];
   const pending=pendingMigrations(before);
   // Do not silently initialize an untracked existing installation.
   if(!exists.rows[0].ledger){const old=await client.query("SELECT to_regclass('public.users') AS users,to_regclass('public.records') AS records");if(old.rows[0].users||old.rows[0].records)throw Error('Existing tables lack a migration ledger; inspect and back up before adopting')}
   if(pending.length&&process.env.HPL_MIGRATION_APPROVED!=='yes')throw Error('Pending migrations require a verified backup and HPL_MIGRATION_APPROVED=yes');
   for(const {version,file} of pending){
    const sql=await readFile(new URL('./'+file,import.meta.url),'utf8');
    // Initial schema file already owns its transaction.
    if(version===1)await client.query(sql);
    else{await client.query('BEGIN');try{await client.query(sql);await client.query('COMMIT')}catch(error){await client.query('ROLLBACK');throw error}}
   }
   if(pendingMigrations(await versions()).length)throw Error('Migration ledger incomplete');
   console.log('PostgreSQL schema version '+schemaVersion+' is ready; '+pending.length+' migrations applied.');
  }catch(error){await client.query('ROLLBACK').catch(()=>{});throw error}
 }finally{await client.query('SELECT pg_advisory_unlock(61710715)');client.release()}
}finally{await pool.end()}
