import {schemaVersion,pendingMigrations,integritySql} from './database-policy.mjs';
import {getOrganization} from './organization.mjs';
import {runtimePrivilegeAudit} from './data-governance.mjs';
export const manualGates=Object.freeze(['device_acceptance','push_delivery','pilot_signoff','restore_drill','backup_offsite','least_privilege_review','malware_and_retention','monitoring_and_incidents','distribution_review','training_handover']);
export const technicalGates=Object.freeze(['production_mode','production_target','administrator_mfa','push_configuration','schema_current','runtime_role_flags','referential_integrity','organization_configured','admin_onboarding','department_onboarding','pilot_closed','feedback_reviewed']);
export function readinessReport({revision,checks,stage,environment}){
 const list=Array.isArray(checks)?checks:[],keys=new Set(list.map(c=>c?.key));
 const technicalReady=environment==='production'&&stage==='closed'&&list.length===technicalGates.length&&keys.size===technicalGates.length&&technicalGates.every(key=>list.some(c=>c?.key===key&&c.status==='pass'));
 return {revision,environment,stage,checks:list,technicalReady,manualGates:[...manualGates],releaseApproved:false};
}
export async function getReleaseReadiness(db,user,{revision='local',env=process.env,realPostgres=false,pushAvailable=false}={}){
 const checks=[],add=(key,pass)=>checks.push({key,status:pass?'pass':'blocked'}),unknown=key=>checks.push({key,status:'unknown'});
 const production=env.NODE_ENV==='production';
 add('production_mode',production&&env.SEED_DEMO!=='true'&&realPostgres);
 // Explicit release target, never infer production from NODE_ENV on a review host.
 add('production_target',env.HPL_DEPLOYMENT_TIER==='production');
 // No enrolled MFA implementation yet. Never mark production technically ready.
 add('administrator_mfa',false);
 add('push_configuration',pushAvailable);
 if(realPostgres){
  const rows=await db.prepare('SELECT version FROM schema_migrations ORDER BY version').all();
  let valid=false;try{valid=pendingMigrations(rows.map(r=>r.version)).length===0&&rows.length===schemaVersion}catch{}
  add('schema_current',valid);
  const role=await runtimePrivilegeAudit(db);
  if(role.flags)add('runtime_role_flags',role.restricted);else unknown('runtime_role_flags');
 }else{unknown('schema_current');unknown('runtime_role_flags')}
 const integrity=await db.prepare(integritySql).get();
 add('referential_integrity',['orphan_assignments','orphan_attachments','orphan_sessions'].every(k=>Number(integrity[k])===0));
 const org=await getOrganization(db,user),selected=org.departments.filter(d=>d.selected);
 add('organization_configured',org.config.departments.length>0&&selected.length===org.config.departments.length);
 add('admin_onboarding',org.onboarding.completed.length===org.onboarding.required.length);
 add('department_onboarding',selected.length>0&&selected.every(d=>d.managers>0&&d.employees>0&&d.readyManagers===d.managers&&d.readyEmployees===d.employees&&d.pendingPassword===0));
 add('pilot_closed',org.config.stage==='closed');
 const feedback=await db.prepare("SELECT count(*) count FROM pilot_feedback WHERE status<>'resolved'").get();
 add('feedback_reviewed',Number(feedback.count)===0);
 return readinessReport({revision,checks,stage:org.config.stage,environment:env.HPL_DEPLOYMENT_TIER==='production'?'production':'review'});
}
