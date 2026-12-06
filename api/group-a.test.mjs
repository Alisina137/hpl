import test from 'node:test';
import assert from 'node:assert/strict';
import {recordView,projectedRecord} from './record-privacy.mjs';
import {mobileRecordQuery,filterMobileRows} from './mobile-records.mjs';
import {sessionLifetimeMs,validateDatabaseEnvironment} from './security.mjs';
import {privilegeRestricted,retentionCutoff} from './data-governance.mjs';
import {modules} from './modules.mjs';
test('all unassigned record views exclude private and unknown payload fields',()=>{
 for(const module of Object.keys(modules)){
  const row={id:2,module,name:'Sensitive name',external_key:'fixture',status:modules[module].statuses[0],assigned_to:8,version:1,payload:JSON.stringify({contact:'secret',field_note:'secret',description:'secret',note:'secret',serial:'secret',driver:'secret',unknown:'secret',priority:'High',position:'Engineer',channel:'Phone'}),internal_secret:'secret'};
  const employee={id:7,role:'employee',module},view=recordView(row,module,employee);
  assert.equal(view.privacyRestricted,true);assert.deepEqual(view.allowed_statuses,[]);assert.doesNotMatch(JSON.stringify(view),/"secret"/);
  assert.equal(recordView(row,module,{id:8,role:'employee',module}).payload.contact,'secret');
  assert.equal(recordView(row,module,{id:1,role:'admin'}).payload.contact,'secret');
  assert.equal(view.name,['support','recruitment'].includes(module)?'fixture':'Sensitive name');
  const q=mobileRecordQuery(module,{q:'secret'},employee);
  assert.equal(filterMobileRows(module,[row],q,'2026-12-06',employee).length,0);
 }
});
test('new session policy is bounded and production target fails closed on insecure origins or long admin sessions',()=>{
 assert.equal(sessionLifetimeMs('admin',{}),168*3600000);assert.equal(sessionLifetimeMs('admin',{HPL_ADMIN_SESSION_HOURS:'12'}),12*3600000);
 for(const v of ['0','169','1.5','-1','bad'])assert.throws(()=>sessionLifetimeMs('admin',{HPL_ADMIN_SESSION_HOURS:v}));
 const prod={NODE_ENV:'production',HPL_DEPLOYMENT_TIER:'production',DATABASE_URL:'postgresql://u:p@db.example.test/db',HPL_ADMIN_SESSION_HOURS:'12',FIELDOPS_ALLOWED_ORIGINS:'https://app.example.test'};
 assert.doesNotThrow(()=>validateDatabaseEnvironment(prod));assert.throws(()=>validateDatabaseEnvironment({...prod,FIELDOPS_ALLOWED_ORIGINS:'http://app.example.test'}));assert.throws(()=>validateDatabaseEnvironment({...prod,HPL_ADMIN_SESSION_HOURS:'48'}));
});
test('privilege flags are fail-closed and retention preview has bounded cutoff',()=>{
 const flags=Object.fromEntries(['rolsuper','rolcreaterole','rolcreatedb','rolbypassrls','schema_create','owns_relations','elevated_membership'].map(k=>[k,false]));
 assert.equal(privilegeRestricted(flags),true);for(const k of Object.keys(flags))assert.equal(privilegeRestricted({...flags,[k]:true}),false);assert.equal(privilegeRestricted({}),false);
 assert.equal(retentionCutoff(0),null);assert.throws(()=>retentionCutoff(-1));assert.equal(retentionCutoff(30,Date.parse('2026-12-06T00:00:00Z')),'2026-11-06T00:00:00.000Z');
});

import {restoreTarget} from './restore-policy.mjs';
test('restore target rejects live, pooled, non-Neon and unapproved databases',()=>{
 const safe='postgresql://owner:secret@ep-isolated.neon.tech/hpl-restore-drill';
 assert.equal(restoreTarget(safe,'isolated-empty-database').pathname,'/hpl-restore-drill');
 for(const value of [safe.replace('hpl-restore-drill','hpl-review'),safe.replace('ep-isolated','ep-isolated-pooler'),safe.replace('ep-isolated','ep-divine-dew-bds712qv'),safe.replace('ep-isolated.neon.tech','localhost')])assert.throws(()=>restoreTarget(value,'isolated-empty-database'));
 assert.throws(()=>restoreTarget(safe,'yes'));
});
