import {Loading,Spinner,BusyLabel} from './loading.jsx';
import React,{useEffect,useState} from 'react';
const API=import.meta.env.VITE_API_URL||'';
const emptyFilters={q:'',status:'',assignment:'all',archive:'active'};
const assignmentLabels={all:'All assignments',mine:'Assigned to me',assigned:'Assigned to anyone',unassigned:'Unassigned'};
const metaLabels={external_key:'External ID',name:'Name',status:'Status',assigned_to:'Assignee ID',assigned_employee:'Assigned employee',created_at:'Created at',updated_at:'Updated at',archived_at:'Archived at',version:'Version'};
export function ExportPanel({spec,selected,token,request,currentFilters,revisionKey}){
 const [filters,setFilters]=useState({...emptyFilters}),[format,setFormat]=useState('report'),[bom,setBom]=useState(true),[preview,setPreview]=useState(null),[busy,setBusy]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[revision,setRevision]=useState(0),[activityOpen,setActivityOpen]=useState(false);
 useEffect(()=>{setPreview(null);setNotice('')},[revisionKey]);
 const params=new URLSearchParams({...filters,format,bom:bom?'1':'0'}).toString();
 const change=(key,value)=>{setFilters(old=>({...old,[key]:value}));setPreview(null);setNotice('');setError('')};
 const reset=value=>{setFilters({...emptyFilters,...value});setPreview(null);setNotice('');setError('')};
 const inspect=async()=>{setBusy('preview');setError('');setNotice('');setPreview(null);try{setPreview(await request('/'+selected+'/export/preview?'+params))}catch(e){setError(e.message)}finally{setBusy('')}};
 const download=async()=>{setBusy('download');setError('');setNotice('');try{
  const response=await fetch(API+'/api/'+selected+'/export?'+params,{headers:{Authorization:'Bearer '+token}});
  if(!response.ok){let message='Unable to export records';try{message=(await response.json()).error||message}catch{}throw Error(message)}
  const file=await response.blob(),url=URL.createObjectURL(file),a=document.createElement('a');
  const filename=response.headers.get('Content-Disposition')?.match(/filename="([^"]+)"/)?.[1];
  a.href=url;a.download=filename||selected+'-'+format+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  const count=response.headers.get('X-Export-Count');setNotice('CSV generated'+(count!==null?' · '+count+' records':'')+'. Export activity saved.');
  setRevision(v=>v+1);
 }catch(e){setError(e.message)}finally{setBusy('')}};
 return <>
 <section className="panel pad transfer-card export-config"><div className="transfer-card-title"><span className="transfer-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v13m-5-5 5 5 5-5M4 15v5h16v-5"/></svg></span><div><div className="eyebrow">EXPORT CSV</div><h2>Export records</h2></div></div><p>Download all matching records, not just the current page.</p>
 <div className="import-toolbar"><button className="secondary" disabled={!!busy} onClick={()=>reset(currentFilters)}>Use current record filters</button><button className="link" disabled={!!busy} onClick={()=>reset(emptyFilters)}>Reset filters</button></div>
 <div className="export-fields">
 <label>Record scope<select disabled={!!busy} value={filters.archive} onChange={e=>change('archive',e.target.value)}><option value="active">Active records</option><option value="archived">Archived records</option><option value="all">Active and archived</option></select></label>
 <label>Status<select disabled={!!busy} value={filters.status} onChange={e=>change('status',e.target.value)}><option value="">All statuses</option>{spec.statuses.map(status=><option key={status}>{status}</option>)}</select></label>
 <label>Assignment<select disabled={!!busy} value={filters.assignment} onChange={e=>change('assignment',e.target.value)}>{Object.entries(assignmentLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
 <label>Search name or ID<input disabled={!!busy} value={filters.q} maxLength={100} placeholder="Optional search" onChange={e=>change('q',e.target.value)}/></label>
 <label>CSV format<select disabled={!!busy} value={format} onChange={e=>{setFormat(e.target.value);setPreview(null);setNotice('')}}><option value="report">Full report — ownership and timestamps</option><option value="import">Import-compatible columns</option></select></label>
 <label className="export-bom"><input type="checkbox" disabled={!!busy} checked={bom} onChange={e=>{setBom(e.target.checked);setPreview(null);setNotice('')}}/> Include UTF-8 BOM (Excel compatibility)</label>
 </div><details className="transfer-rules"><summary>CSV safety &amp; compatibility</summary><div className="hint">Spreadsheet protection is always enabled. Formula-like text is prefixed with an apostrophe in the exported file, without changing database values. Import-compatible columns omit audit metadata; archived records must still be restored before reimporting.</div></details>
 <div className="import-toolbar transfer-export-actions"><button className="primary" disabled={!!busy} onClick={inspect}><BusyLabel busy={busy==='preview'} label="Preparing preview…">Preview export</BusyLabel></button><button className="secondary" disabled={busy||!preview||preview.total>preview.limit} onClick={download}><BusyLabel busy={busy==='download'} label="Downloading…">↓ Download CSV</BusyLabel></button></div>
 {error&&<p className="notice import-error" role="alert">{error}</p>}{notice&&<p className="notice" role="status">{notice}</p>}<button className="link transfer-activity-toggle" type="button" aria-expanded={activityOpen} onClick={()=>setActivityOpen(v=>!v)}>{activityOpen?'Hide export activity':'View export activity'}</button>
 </section>
 {preview&&<section className="panel pad transfer-full export-results app-reveal-content"><div className="eyebrow">EXPORT PREVIEW</div><h2>{preview.total.toLocaleString()} matching records</h2><p>{preview.fields.length} columns · {preview.format==='report'?'Full report':'Import-compatible columns'} · {preview.bom?'UTF-8 with BOM':'UTF-8 without BOM'}. Preview shows up to 10 rows; the download uses current matching data.</p>{preview.total>preview.limit&&<p className="notice import-error">Maximum {preview.limit.toLocaleString()} records per export. Narrow the filters.</p>}<div className="tablewrap"><table><thead><tr>{preview.fields.map(key=><th key={key}>{metaLabels[key]||spec.labels[key]||key}</th>)}</tr></thead><tbody>{preview.sample.map((row,index)=><tr key={index}>{preview.fields.map(key=><td key={key}>{String(row[key]??'')||'—'}</td>)}</tr>)}</tbody></table>{!preview.total&&<div className="empty">No records match these filters. A header-only CSV is available.</div>}</div></section>}
 {activityOpen&&<div className="transfer-full export-history-area"><ExportHistory selected={selected} request={request} revision={revision}/></div>}
 </>;
}
function ExportHistory({selected,request,revision}){
 const [data,setData]=useState(null),[page,setPage]=useState(1),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{let current=true;setLoading(true);setError('');request('/'+selected+'/export/history?page='+page).then(value=>{if(current)setData(value)}).catch(e=>{if(current)setError(e.message)}).finally(()=>{if(current)setLoading(false)});return()=>{current=false}},[selected,page,revision,retry]);
 return <section className="panel pad"><div className="eyebrow">EXPORT ACTIVITY</div><div className="import-toolbar"><h2>Recent exports</h2><button className="secondary" disabled={loading} onClick={()=>setRetry(v=>v+1)}><BusyLabel busy={loading} label="Refreshing…">↻ Refresh</BusyLabel></button></div><p>Each generated CSV is audited with the responsible user, row count and applied filter categories. Previous file contents are not retained.</p>{error&&<p className="notice import-error" role="alert">{error}</p>}{loading?<Loading label="Loading export activity…"/>:<><div className="tablewrap app-reveal-content"><table><thead><tr><th>Exported by</th><th>Date</th><th>Records</th><th>Format</th><th>Scope / filters</th></tr></thead><tbody>{(data?.events||[]).map(e=><tr key={e.id}><td>{e.actor}</td><td>{e.created_at}</td><td>{e.count}</td><td>{e.format==='report'?'Full report':'Import columns'}</td><td>{[e.archive,e.status||'All statuses',assignmentLabels[e.assignment],e.searchApplied?'Search applied':null].filter(Boolean).join(' · ')}</td></tr>)}</tbody></table>{!data?.events?.length&&<div className="empty">No exports recorded yet.</div>}</div><div className="pagination"><span>{data?.total??0} exports · Page {page}</span><div><button disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><button disabled={page*20>=(data?.total??0)} onClick={()=>setPage(p=>p+1)}>Next</button></div></div></>}</section>;
}
