import {readFileSync,writeFileSync,realpathSync} from 'node:fs';
import {resolve,dirname,relative,isAbsolute,sep} from 'node:path';
import {execFileSync} from 'node:child_process';
import {manualGates} from '../api/release-readiness.mjs';
import {evaluateEvidence} from './release-evidence.mjs';
try{
 const revision=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const baseline=JSON.parse(readFileSync(new URL('../mobile/release-baseline.json',import.meta.url),'utf8'));
 const args=process.argv.slice(2);
 if(args.length!==2||!['--template','--check'].includes(args[0]))throw Error('Usage: npm run release:evidence -- --template <outside-repo.json> OR --check <file.json>');
 const root=realpathSync(execFileSync('git',['rev-parse','--show-toplevel'],{encoding:'utf8'}).trim()),dest=resolve(args[1]),parent=realpathSync(dirname(dest)),candidate=resolve(parent,dest.split(sep).at(-1)),rel=relative(root,candidate);
 if(!rel||!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep))throw Error('Evidence files must be outside repository');
 if(args[0]==='--template'){
  const template={revision,runtime:baseline.runtime,environment:'production',approver:'',checks:Object.fromEntries(manualGates.map(k=>[k,{status:'pending',at:null,reference:''}]))};
  writeFileSync(candidate,JSON.stringify(template,null,2)+'\n',{flag:'wx',mode:0o600});
  console.log('Blank evidence template created. Complete only with actual evidence; never include secrets or personal records.');
 }else{
  const evidence=JSON.parse(readFileSync(realpathSync(candidate),'utf8')),errors=evaluateEvidence(evidence,{revision,runtime:baseline.runtime});
  if(errors.length){for(const e of errors)console.error(e);process.exitCode=1}else console.log('Manual evidence format and revision checks passed. This is not launch approval; independently verify live production readiness and authorized sign-off.');
 }
}catch{console.error('Release evidence command failed. Check arguments, Git checkout and file path; existing files are never overwritten.');process.exitCode=1}
