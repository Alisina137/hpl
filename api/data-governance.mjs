// PostgreSQL-only read-only privilege inspection. No role changes or grants.
export const privilegeSql="SELECT r.rolsuper,r.rolcreaterole,r.rolcreatedb,r.rolbypassrls,has_schema_privilege(current_user,'public','CREATE') AS schema_create,EXISTS(SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relkind IN ('r','p','S') AND pg_has_role(current_user,c.relowner,'MEMBER')) AS owns_relations,EXISTS(SELECT 1 FROM pg_roles p WHERE p.oid<>r.oid AND pg_has_role(current_user,p.oid,'MEMBER') AND (p.rolsuper OR p.rolcreaterole OR p.rolcreatedb OR p.rolbypassrls)) AS elevated_membership FROM pg_roles r WHERE r.rolname=current_user";
export function privilegeRestricted(row){return !!row&&['rolsuper','rolcreaterole','rolcreatedb','rolbypassrls','schema_create','owns_relations','elevated_membership'].every(k=>row[k]===false)}
export async function runtimePrivilegeAudit(db){const row=await db.prepare(privilegeSql).get();return {restricted:privilegeRestricted(row),flags:row||null}}
export function retentionCutoff(days,now=Date.now()){if(!Number.isInteger(days)||days<0||days>3650)throw Error('Invalid retention period');return days?new Date(now-days*86400000).toISOString():null}
export async function retentionInventory(db,{days,now=Date.now(),postgres=false}){
 const cutoff=retentionCutoff(days,now),stamp=postgres?cutoff:cutoff?.slice(0,19).replace('T',' ');
 const reports=cutoff?await db.prepare("SELECT COUNT(*) count FROM imports WHERE created_at<=? AND (row_report IS NOT NULL OR errors<>'[]')").get(stamp):{count:0};
 const sessions=await db.prepare('SELECT COUNT(*) count FROM sessions WHERE expires_at<=?').get(now);
 const reads=await db.prepare('SELECT COUNT(*) count FROM notification_reads WHERE read_at<?').get(now-60*86400000);
 const onboarding=await db.prepare('SELECT COUNT(*) count FROM onboarding_checks c JOIN users u ON u.id=c.user_id WHERE c.account_version<>u.account_version').get();
 return {reportRetentionDays:days,expiredReportContent:Number(reports.count),expiredSessions:Number(sessions.count),oldNotificationReads:Number(reads.count),obsoleteOnboarding:Number(onboarding.count),automaticDeletion:false};
}
