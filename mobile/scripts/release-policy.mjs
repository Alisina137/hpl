// Exact locked-release change detector. Not a cryptographic integrity check.
export const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
export function fingerprint(v){let x=0xcbf29ce484222325n;const s=typeof v==='string'?v.replace(/\r\n/g,'\n'):JSON.stringify(canonical(v));for(let i=0;i<s.length;i++){x^=BigInt(s.charCodeAt(i));x=BigInt.asUintN(64,x*0x100000001b3n)}return x.toString(16).padStart(16,'0')}
export function releaseErrors({baseline:b,app,configSource,eas,packageJson,lock},installedRuntime=null){
 const c=app.expo,p=eas.build?.preview,errors=[];
 if(c.version!==b.runtime||c.android?.versionCode!==b.versionCode||c.android?.runtimeVersion?.policy!=='appVersion')errors.push('Android runtime/version changed; review native compatibility and prepare a new baseline.');
 if(c.owner!==b.owner||c.slug!==b.slug||c.android?.package!==b.package||c.extra?.eas?.projectId!==b.projectId||c.updates?.url!=='https://u.expo.dev/'+b.projectId||c.updates?.enabled!==true)errors.push('Existing EAS project identity or updates configuration changed.');
 if(p?.channel!==b.channel||p?.environment!==b.environment||p?.android?.buildType!=='apk'||p?.distribution!=='internal')errors.push('Preview profile changed.');
 if(fingerprint(packageJson.dependencies)!==fingerprint(b.dependencies)||fingerprint(lock)!==b.lockFingerprint)errors.push('Dependency or lockfile changed; review native compatibility before OTA.');
 if(fingerprint(app)!==b.appFingerprint||fingerprint(configSource)!==b.configFingerprint||fingerprint(eas)!==b.easFingerprint)errors.push('App or EAS configuration changed; review native compatibility before OTA.');
 if(installedRuntime!==null&&installedRuntime!==b.runtime)errors.push('Set HPL_INSTALLED_RUNTIME='+b.runtime+' only after installing and verifying the consolidated APK.');
 return errors;
}
