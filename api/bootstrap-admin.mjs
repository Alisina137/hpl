import bcrypt from 'bcryptjs';
import pg from 'pg';
const {DATABASE_URL,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
if(!DATABASE_URL||!ADMIN_EMAIL||!ADMIN_PASSWORD||ADMIN_PASSWORD.length<14)throw Error('DATABASE_URL, ADMIN_EMAIL and ADMIN_PASSWORD (14+ characters) are required');
const pool=new pg.Pool({connectionString:DATABASE_URL,max:1,connectionTimeoutMillis:10000});
try{
 const existing=await pool.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
 if(existing.rowCount)throw Error('An administrator already exists; bootstrap aborted');
 const result=await pool.query("INSERT INTO users(name,email,password_hash,role,module,must_change_password) VALUES($1,$2,$3,'admin',NULL,1) RETURNING id",[
  'Administrator',ADMIN_EMAIL.trim().toLowerCase(),await bcrypt.hash(ADMIN_PASSWORD,12)
 ]);
 console.log('Administrator created, ID:',result.rows[0].id,'— change the temporary password at first login');
}finally{await pool.end()}
