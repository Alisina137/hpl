import {modules} from './modules.mjs';
import {privateNames} from './record-privacy.mjs';
export function recordFilters(module,query,user){
 if(!Object.hasOwn(modules,module))throw Error('Unknown workspace');
 const q=String(query.q||'').slice(0,100),status=String(query.status||''),assignment=String(query.assignment||'all'),archive=String(query.archive||'active');
 if(status&&!modules[module].statuses.includes(status))throw Error('Invalid status');
 if(!['all','mine','unassigned','assigned'].includes(assignment))throw Error('Invalid assignment filter');
 if(!['active','archived','all'].includes(archive))throw Error('Invalid archive filter');
 if(user.role==='employee'&&archive!=='active')throw Object.assign(Error('Archive access requires a manager'),{httpStatus:403});
 const pattern='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
 const args=[module];let where='module=?';
 if(q){
  if(user.role==='employee'&&privateNames(module)){where+=" AND ((assigned_to=? AND name LIKE ? ESCAPE '\\') OR external_key LIKE ? ESCAPE '\\')";args.push(user.id,pattern,pattern)}
  else {where+=" AND (name LIKE ? ESCAPE '\\' OR external_key LIKE ? ESCAPE '\\')";args.push(pattern,pattern)}
 }
 if(status){where+=' AND status=?';args.push(status)}
 if(archive==='active')where+=' AND archived_at IS NULL';
 if(archive==='archived')where+=' AND archived_at IS NOT NULL';
 if(assignment==='mine'){where+=' AND assigned_to=?';args.push(user.id)}
 if(assignment==='unassigned')where+=' AND assigned_to IS NULL';
 if(assignment==='assigned')where+=' AND assigned_to IS NOT NULL';
 return {where,args,filters:{q,status,assignment,archive}};
}

export function recordOrder(module,sort='recent',user){
 if(sort==='recent')return 'updated_at DESC,id DESC';
 if(sort==='oldest')return 'updated_at ASC,id ASC';
 if(sort==='name')return user.role==='employee'&&privateNames(module)?'LOWER(external_key) ASC,id ASC':'LOWER(name) ASC,id ASC';
 throw Error('Invalid record filters');
}
