import {schemaVersion,pendingMigrations,integritySql} from './database-policy.mjs';
export function maintenanceStatus({health,integrity,expiredSessions,obsoleteOnboarding,unresolvedFeedback,push}){
 return {databaseReady:health.ok,integrityOk:['orphan_assignments','orphan_attachments','orphan_sessions'].every(k=>Number(integrity[k])===0),expiredSessions:Number(expiredSessions),obsoleteOnboarding:Number(obsoleteOnboarding),unresolvedFeedback:Number(unresolvedFeedback),push:{enabled:!!push.enabled,running:!!push.running,cycles:push.cycles,failedCycles:push.failedCycles,deviceFailures:push.deviceFailures,receiptFailures:push.receiptFailures,invalidDevices:push.invalidDevices,accepted:push.accepted,lastFinishedAt:push.lastFinishedAt},automaticCleanup:false};
}
export async function getMaintenance(db,{health,push,now=Date.now(),realPostgres=false}){
 const integrity=await db.prepare(integritySql).get();
 const expired=await db.prepare('SELECT COUNT(*) count FROM sessions WHERE expires_at<=?').get(now);
 const obsolete=await db.prepare('SELECT COUNT(*) count FROM onboarding_checks c JOIN users u ON u.id=c.user_id WHERE c.account_version<>u.account_version').get();
 const feedback=await db.prepare("SELECT COUNT(*) count FROM pilot_feedback WHERE status<>'resolved'").get();
 let schemaCurrent=null;
 if(realPostgres){const rows=await db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();try{schemaCurrent=rows.length===schemaVersion&&pendingMigrations(rows.map(r=>r.version)).length===0}catch{schemaCurrent=false}}
 return {...maintenanceStatus({health,integrity,expiredSessions:expired.count,obsoleteOnboarding:obsolete.count,unresolvedFeedback:feedback.count,push}),schemaCurrent};
}
