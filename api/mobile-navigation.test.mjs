import test from 'node:test';
import assert from 'node:assert/strict';
import {tabsFor,startTab,canNavigate,isRecordRoute,backDestination} from '../mobile/src/navigation/routes.js';
import {normalizeEndpoint,defaultServer,REVIEW_API} from '../mobile/src/features/auth/connection.js';
import {tr} from '../mobile/localization.js';
test('role tab destinations and back behavior are explicit',()=>{
 assert.deepEqual(tabsFor('employee').map(t=>t.key),['home','mine','records','profile']);
 assert.deepEqual(tabsFor('manager').map(t=>t.key),['home','records','team','activity','profile']);
 assert.deepEqual(tabsFor('admin').map(t=>t.key),['overview','workspaces','team','activity','profile']);
 assert.equal(startTab('admin'),'overview');assert.equal(startTab('employee'),'home');assert.equal(startTab('unknown'),null);
 assert.equal(canNavigate('employee','team'),false);assert.equal(canNavigate('manager','workspaces'),false);assert.equal(canNavigate('admin','mine'),false);
 assert.equal(isRecordRoute('workspaces',false),false);assert.equal(isRecordRoute('workspaces',true),true);assert.equal(isRecordRoute('home',false),false);
 assert.deepEqual(backDestination('admin','workspaces',true),{tab:'workspaces',workspaceOpen:false});assert.deepEqual(backDestination('manager','team',false),{tab:'home',workspaceOpen:false});assert.equal(backDestination('employee','home',false),null);
 for(const role of ['employee','manager','admin'])for(const t of tabsFor(role))for(const lang of ['fa','ps'])assert.notEqual(tr(lang,t.label),t.label,t.label);
});
test('production API endpoints require HTTPS; development supports explicit local origin',()=>{
 assert.equal(defaultServer('',false),REVIEW_API);assert.equal(defaultServer('',true),'http://10.0.2.2:4000');
 assert.equal(normalizeEndpoint('https://example.test/',false),'https://example.test');
 assert.equal(normalizeEndpoint('http://127.0.0.1:4000',true),'http://127.0.0.1:4000');
 for(const input of ['http://127.0.0.1:4000','https://user:secret@example.test','https://example.test/path','https://example.test/?q=1','file:///a','bad'])assert.equal(normalizeEndpoint(input,false),null);
});
