import pg from 'pg';
import {privilegeSql,privilegeRestricted} from '../api/data-governance.mjs';
import {directDatabaseUrl,pendingMigrations,integritySql} from '../api/database-policy.mjs';
let pool,client;
try{
 const url=directDatabaseUrl(process.env.DATABASE_URL);pool=new pg.Pool({connectionString:url.toString(),max:1,connectionTimeoutMillis:60000});
 client=await pool.connect();await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const versions=(await client.query('SELECT version FROM schema_migrations ORDER BY version')).rows.map(r=>r.version);
 const pending=pendingMigrations(versions);
 const counts=(await client.query(integritySql)).rows[0];
 const privileges=(await client.query(privilegeSql)).rows[0];
 const restrictedRuntime=privilegeRestricted(privileges);
 await client.query('COMMIT');
 console.log(JSON.stringify({schemaVersion:Number(versions.at(-1)||0),pendingMigrations:pending.length,counts,privileges,restrictedRuntime},null,2));
 if(pending.length||Object.entries(counts).some(([k,v])=>k.startsWith('orphan_')&&Number(v)!==0))process.exitCode=1;
}catch(error){console.error('Database audit failed:',String(error.code||error.name||'unknown').replace(/[^a-zA-Z0-9_-]/g,''));process.exitCode=1}
finally{if(client){await client.query('ROLLBACK').catch(()=>{});client.release()}await pool?.end()}
