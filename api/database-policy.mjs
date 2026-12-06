export const schemaVersion=11;
export const migrationFiles=Object.freeze(['schema-postgres.sql','migrations/002-inventory-serial.sql','migrations/003-record-lifecycle.sql','migrations/004-import-jobs.sql','migrations/005-account-lifecycle.sql','migrations/006-structured-audit.sql','migrations/007-audit-actor-snapshot.sql','migrations/008-list-performance.sql','migrations/009-notifications.sql','migrations/010-record-attachments.sql','migrations/011-organization-pilot.sql']);
export function pendingMigrations(versions){
 const numbers=versions.map(Number).sort((a,b)=>a-b);
 if(numbers.some((n,i)=>n!==i+1)||numbers.length>schemaVersion)throw Error('Unexpected migration history; inspect database before proceeding');
 return migrationFiles.slice(numbers.length).map((file,i)=>({version:numbers.length+i+1,file}));
}
export function directDatabaseUrl(input){
 let url;try{url=new URL(input)}catch{throw Error('A real PostgreSQL connection URL is required')}
 if(!['postgres:','postgresql:'].includes(url.protocol)||!url.hostname||!url.username||!url.pathname.slice(1)||url.hash)throw Error('A real PostgreSQL connection URL is required');
 if(url.hostname.split('.')[0].endsWith('-pooler'))throw Error('Use the direct (unpooled) PostgreSQL connection for maintenance');
 return url;
}
export function dumpEnvironment(input,env=process.env){
 const url=directDatabaseUrl(input);
 if(!url.hostname.endsWith('.neon.tech'))throw Error('This backup tool requires a direct Neon database connection');
 const safe=Object.fromEntries(Object.entries(env).filter(([k])=>!/^PG/i.test(k)&&!['DATABASE_URL','FIELDOPS_BACKUP_PASSPHRASE'].includes(k.toUpperCase())));
 return {...safe,PGHOST:url.hostname,PGPORT:url.port||'5432',PGDATABASE:decodeURIComponent(url.pathname.slice(1)),PGUSER:decodeURIComponent(url.username),PGPASSWORD:decodeURIComponent(url.password),PGSSLMODE:'verify-full',PGCONNECT_TIMEOUT:'15'};
}
export const integritySql=`SELECT
 (SELECT count(*) FROM users) AS users,
 (SELECT count(*) FROM records) AS records,
 (SELECT count(*) FROM audit) AS audit_events,
 (SELECT count(*) FROM record_attachments) AS attachments,
 (SELECT count(*) FROM records r LEFT JOIN users u ON r.assigned_to=u.id WHERE r.assigned_to IS NOT NULL AND u.id IS NULL) AS orphan_assignments,
 (SELECT count(*) FROM record_attachments a LEFT JOIN records r ON a.record_id=r.id WHERE r.id IS NULL) AS orphan_attachments,
 (SELECT count(*) FROM sessions s LEFT JOIN users u ON s.user_id=u.id WHERE u.id IS NULL) AS orphan_sessions`;

// A truly empty new database needs initialization, not a pre-migration data backup.
export function migrationApprovalRequired(pending,hasLedger,hasExistingRelations){return pending.length>0&&(hasLedger||hasExistingRelations)}
