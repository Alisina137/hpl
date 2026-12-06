import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {releaseErrors} from './release-policy.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const baseline=json('release-baseline.json'),ota=process.argv.includes('--ota');
const errors=releaseErrors({baseline,app:json('app.json'),configSource:read('app.config.js'),eas:json('eas.json'),packageJson:json('package.json'),lock:json('package-lock.json')},ota?(process.env.HPL_INSTALLED_RUNTIME||''):null);
try{const hash=createHash('sha256').update(readFileSync(new URL('../assets/hpl-icon.png',import.meta.url))).digest('hex');if(hash!==baseline.brandIconSha256)errors.push('Launcher icon changed; review native branding before OTA.')}catch{errors.push('Approved launcher icon is missing.')}
if(errors.length){for(const e of errors)console.error(e);process.exitCode=1}else console.log('Release checks passed: '+baseline.owner+'/'+baseline.slug+' | '+baseline.channel+' | Android runtime '+baseline.runtime+(ota?' | OTA runtime confirmed by operator':' | no release published'));
