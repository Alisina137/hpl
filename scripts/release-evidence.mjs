// Local operator evidence only; no secrets, automatic sign-off or publication.
import {manualGates} from '../api/release-readiness.mjs';
export function evaluateEvidence(evidence,{revision,runtime,now=Date.now()}){
 const errors=[],data=evidence&&typeof evidence==='object'?evidence:{};
 if(!/^[a-f0-9]{40}$/.test(revision)||data.revision!==revision)errors.push('Evidence must match the exact candidate commit.');
 if(data.runtime!==runtime)errors.push('Evidence must match the approved Android runtime.');
 if(data.environment!=='production')errors.push('Production environment evidence required.');
 if(typeof data.approver!=='string'||!data.approver.trim()||data.approver.length>120)errors.push('Named release approver required.');
 for(const key of manualGates){const item=data.checks?.[key],at=Date.parse(item?.at||'');if(item?.status!=='pass'||typeof item.reference!=='string'||!item.reference.trim()||item.reference.length>240||!Number.isFinite(at)||at>now||now-at>30*86400000)errors.push('Missing, failed or expired evidence: '+key)}
 return errors;
}
