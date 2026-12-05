import test from 'node:test';
import assert from 'node:assert/strict';
import {profileShortcuts,profileText,profileMessages,profileInitials,utf8Length,passwordRules,canSavePassword} from '../mobile/src/features/profile/model.js';
import {tr} from '../mobile/localization.js';
test('profile shortcuts follow role permissions',()=>{
 assert.deepEqual(profileShortcuts('employee').map(x=>x.key),['home','mine','records']);
 assert.deepEqual(profileShortcuts('manager').map(x=>x.key),['home','records','team','activity']);
 assert.deepEqual(profileShortcuts('admin').map(x=>x.key),['overview','workspaces','team','activity']);
 assert.deepEqual(profileShortcuts('unknown'),[]);
});
test('profile strings and identity display are localized',()=>{
 for(const k of Object.keys(profileMessages))for(const lang of ['fa','ps'])assert.notEqual(profileText(lang,k,tr),k);
 assert.equal(profileInitials('Ali Sarwari'),'AS');assert.equal(profileInitials('علی سروری'),'عس');assert.equal(profileInitials(' '),'•');
});
test('password requirements include UTF-8 byte limit and confirmation',()=>{
 assert.equal(utf8Length('aéا😀'),9);
 assert.equal(canSavePassword('old','newpassword1','newpassword1'),true);
 assert.equal(canSavePassword('old','short','short'),false);
 assert.equal(canSavePassword('samepassword','samepassword','samepassword'),false);
 assert.equal(canSavePassword('old','newpassword1','different1'),false);
 assert.equal(canSavePassword('old','😀'.repeat(18),'😀'.repeat(18)),true);
 assert.equal(canSavePassword('old','😀'.repeat(19),'😀'.repeat(19)),false);
 assert.equal(passwordRules('old','', '').match,false);
});
