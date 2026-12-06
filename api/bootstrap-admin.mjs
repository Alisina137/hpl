import bcrypt from 'bcryptjs';
import pg from 'pg';
import {validPassword} from './security.mjs';
const {DATABASE_URL,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
if(!DATABASE_URL||typeof ADMIN_EMAIL!=='string'||ADMIN_EMAIL.trim().length>254||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ADMIN_EMAIL.trim())||!validPassword(ADMIN_PASSWORD,14))throw Error('DATABASE_URL, valid ADMIN_EMAIL and ADMIN_PASSWORD (14+ characters, max 72 UTF-8 bytes) are required');
const pool=new pg.Pool({connectionString:DATABASE_URL,max:1,connectionTimeoutMillis:10000});
let client;
try{
 const passwordHash=await bcrypt.hash(ADMIN_PASSWORD,12);
 client=await pool.connect();
 await client.query('BEGIN');
 // Share the account lifecycle lock; concurrent bootstrap attempts cannot
 // both create an administrator. Never use bootstrap for password recovery.
 await client.query('SELECT pg_advisory_xact_lock(61710716)');
 const existing=await client.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
 if(existing.rowCount)throw Error('An administrator already exists; bootstrap aborted');
 const result=await client.query("INSERT INTO users(name,email,password_hash,role,module,must_change_password) VALUES($1,$2,$3,'admin',NULL,1) RETURNING id",['Administrator',ADMIN_EMAIL.trim().toLowerCase(),passwordHash]);
 await client.query('COMMIT');
 console.log('Administrator created, ID:',result.rows[0].id,'— change the temporary password at first login');
}catch(error){if(client)await client.query('ROLLBACK').catch(()=>{});throw error}
finally{client?.release();await pool.end()}
