import {readFileSync,writeFileSync} from 'node:fs';
const appPath=new URL('../app.json',import.meta.url);
const easPath=new URL('../eas.json',import.meta.url);
const packagePath=new URL('../package.json',import.meta.url);
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const write=(path,value)=>writeFileSync(path,JSON.stringify(value,null,2)+'\n');
const app=read(appPath),eas=read(easPath),pkg=read(packagePath);
const config=app.expo;
const id=config?.extra?.eas?.projectId;
if(typeof id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)){
 console.error('Existing EAS project ID missing. Run eas project:info and link the existing alisina137/fieldops-suite project before continuing. Do not create a new project.');
 process.exit(1);
}
if(config.slug!=='fieldops-suite'||config.android?.package!=='com.fieldopssuite.demo'||(config.owner&&config.owner!=='alisina137')){
 console.error('Unexpected Expo project or Android package. Verify the existing project before continuing.');
 process.exit(1);
}
if(!pkg.dependencies?.['expo-updates']){
 console.error('Install the SDK-compatible native dependency first: npx expo install expo-updates');
 process.exit(1);
}
const url='https://u.expo.dev/'+id;
if(config.updates?.url&&config.updates.url!==url){
 console.error('The existing update URL does not match this project ID. Verify your project before continuing.');
 process.exit(1);
}
if(!eas.build?.preview){console.error('Missing preview build profile.');process.exit(1)}
config.runtimeVersion={policy:'fingerprint'};
config.android.runtimeVersion={policy:'appVersion'};
config.updates={...config.updates,enabled:true,url,checkAutomatically:'ON_LOAD',fallbackToCacheTimeout:0};
eas.build.preview={...eas.build.preview,channel:'preview',environment:'preview'};
write(appPath,app);write(easPath,eas);
console.log('Expo Update configuration verified and saved.');
console.log('Project: '+(config.owner||'alisina137')+'/'+config.slug);
console.log('Android package: '+config.android.package);
console.log('Channel: preview | Android runtime: appVersion (bump version on native changes); iOS: fingerprint | Check: on launch');
console.log('Run npm run release:check; build only for a reviewed native change. Use EAS Update for compatible JavaScript changes.');
