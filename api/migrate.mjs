import {readFile} from 'node:fs/promises';
import pg from 'pg';
if(!process.env.DATABASE_URL||process.env.DATABASE_URL.startsWith('pg-mem://'))throw Error('A real DATABASE_URL is required for migrations');
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1,connectionTimeoutMillis:10000});
try{
 const client=await pool.connect();
 try{
  // PostgreSQL advisory lock prevents concurrent migration owners.
  await client.query('SELECT pg_advisory_lock(61710715)');
  try{await client.query(await readFile(new URL('./schema-postgres.sql',import.meta.url),'utf8'));await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/002-inventory-serial.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/003-record-lifecycle.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/004-import-jobs.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/005-account-lifecycle.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/006-structured-audit.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/007-audit-actor-snapshot.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/008-list-performance.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/009-notifications.sql',import.meta.url),'utf8'));await client.query('COMMIT');await client.query('BEGIN');await client.query(await readFile(new URL('./migrations/010-record-attachments.sql',import.meta.url),'utf8'));await client.query('COMMIT')}
  catch(error){await client.query('ROLLBACK');throw error}
  const applied=await client.query('SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1');
  if(Number(applied.rows[0]?.version)!==10)throw Error('Schema version 10 did not apply');
  console.log('PostgreSQL schema version 10 is ready');
 }finally{await client.query('SELECT pg_advisory_unlock(61710715)');client.release()}
}finally{await pool.end()}
