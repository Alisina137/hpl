// Keep unsaved organization changes independent from server-side checklist
// refreshes and feedback pagination.
export function sameDepartments(a,b){return a.length===b.length&&a.every(k=>b.includes(k))}
export function organizationDirty(draft,config){return !!config&&(draft.name!==config.name||draft.stage!==config.stage||!sameDepartments(draft.departments,config.departments))}
export function refreshDraft(draft,previous,next){
 if(organizationDirty(draft,previous))return {draft,conflict:previous.version!==next.version};
 return {draft:{name:next.name,departments:next.departments,stage:next.stage},conflict:false};
}
