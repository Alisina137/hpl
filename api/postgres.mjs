import {AsyncLocalStorage} from 'node:async_hooks';
import {readFile} from 'node:fs/promises';

const scope=new AsyncLocalStorage();
function parameterize(sql){
 let index=0;
 return sql.replace('email=? COLLATE NOCASE','LOWER(email)=LOWER(?)').replace(/\?/g,()=>'$'+(++index));
}
function normalize(row){
 if(!row)return row;
 return Object.fromEntries(Object.entries(row).map(([key,value])=>[key,value instanceof Date?value.toISOString():value]));
}
export async function createPostgresDb(url){
 let Pool;
 if(url.startsWith('pg-mem://')){
  const {newDb}=await import('pg-mem');
  const memory=newDb({autoCreateForeignKeyIndices:true});
  Pool=memory.adapters.createPg().Pool;
 }else{
  ({Pool}=await import('pg'));
 }
 const pool=url.startsWith('pg-mem://')?new Pool():new Pool({connectionString:url,max:5,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,statement_timeout:30000});
 if(!url.startsWith('pg-mem://'))pool.on('error',err=>console.error('Database idle connection error',String(err.code||'unknown').replace(/[^A-Za-z0-9_-]/g,'')));
 const query=(sql,args)=>{
  // pg-mem does not implement SQL's ESCAPE clause; PostgreSQL uses the original SQL.
  const statement=url.startsWith('pg-mem://')?sql.replaceAll(" ESCAPE '\\'",""):sql;
  return scope.getStore()?.query(statement,args)||pool.query(statement,args);
 };
 const db={
  prepare(sql){
   const prepared=parameterize(sql);
   return {
    async get(...args){return normalize((await query(prepared,args)).rows[0])},
    async all(...args){return (await query(prepared,args)).rows.map(normalize)},
    async run(...args){
     const table=/^\s*INSERT INTO (users|records|imports|audit)\b/i.exec(prepared)?.[1];
     const statement=table&&!/RETURNING\b/i.test(prepared)?prepared+' RETURNING id':prepared;
     const result=await query(statement,args);
     return {lastInsertRowid:result.rows[0]?.id??null,changes:result.rowCount};
    }
   };
  },
  async exec(sql){await query(sql,[])},
  async transaction(work){
   const client=await pool.connect();let discard=false;
   try{
    await client.query('BEGIN');
    const value=await scope.run(client,work);
    await client.query('COMMIT');
    return value;
   }catch(error){try{await client.query('ROLLBACK')}catch{discard=true}throw error}
   finally{client.release(discard)}
  },
  poolSnapshot(){return {total:Number(pool.totalCount)||0,idle:Number(pool.idleCount)||0,waiting:Number(pool.waitingCount)||0,max:url.startsWith('pg-mem://')?null:5}},
  close(){return pool.end()}
 };
 if(url.startsWith('pg-mem://')){await db.exec(await readFile(new URL('./schema-postgres.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('./migrations/003-record-lifecycle.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('./migrations/004-import-jobs.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('./migrations/005-account-lifecycle.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('./migrations/006-structured-audit.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('./migrations/007-audit-actor-snapshot.sql',import.meta.url),'utf8'));await db.exec('INSERT INTO schema_migrations(version) VALUES (8) ON CONFLICT (version) DO NOTHING');await db.exec(await readFile(new URL('./migrations/009-notifications.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('./migrations/010-record-attachments.sql',import.meta.url),'utf8'));await db.exec(await readFile(new URL('./migrations/011-organization-pilot.sql',import.meta.url),'utf8'))}
 return db;
}
