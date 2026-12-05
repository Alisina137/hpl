import {tr,language} from '../../mobile/localization.js';
import React from 'react';
// All placeholder shapes are decorative; one accessible status per loading region.
const local=key=>tr(language(typeof document==='undefined'?'en':document.documentElement.lang),key);
export function Bone({width='100%',height=14,round=false,className=''}) {
 return <span aria-hidden="true" className={'sk-bone'+(round?' sk-round':'')+(className?' '+className:'')} style={{width,height}}/>;
}
export function SkeletonRows({columns,rows=5,label='Loading records'}){
 return <>{Array.from({length:rows},(_,r)=><tr className="sk-row" key={r} aria-hidden={r!==0}>{columns.map((type,j)=><td key={j}>{r===0&&j===0&&<span className="sk-sr" role="status">{local(label)}</span>}{type==='double'?<div className="sk-lines"><Bone width={r%2?'78%':'90%'} height={15}/><Bone width="58%" height={12}/></div>:type==='pill'?<Bone width={76} height={25} round/>:type==='actions'?<div className="sk-actions"><Bone width={32} height={14}/><Bone width={28} height={14}/></div>:type==='number'?<Bone width={24} height={14}/>:<Bone width={r%2?'72%':'86%'} height={14}/>}</td>)}</tr>)}</>;
}
export function SkeletonTable({columns,rows=5,label='Loading data',headers}){
 return <div className="tablewrap sk-table" aria-busy="true"><table><thead><tr>{columns.map((_,j)=><th key={j}>{headers?.[j]||<Bone width="74%" height={12}/>}</th>)}</tr></thead><tbody><SkeletonRows columns={columns} rows={rows} label={label}/></tbody></table><SkeletonPagination/></div>;
}
export function SkeletonPagination(){return <div className="pagination" aria-hidden="true"><Bone width={105} height={13}/><div><Bone width={72} height={32}/><Bone width={58} height={32}/></div></div>}
export function WorkspaceSkeleton({statuses,organization=false}){
 return <div className="sk-region" role="status" aria-label={local(organization?'Loading organization overview':'Loading workspace metrics')} aria-busy="true">
 <section className={'stats'+(!organization?' domain-stats':'')} aria-hidden="true">{Array.from({length:4},(_,n)=><div key={n} className="stat sk-stat"><Bone width="67%" height={13}/><Bone width="42%" height={30}/><Bone width="80%" height={13}/></div>)}</section>
 {organization?<><div className="section-heading sk-lines"><Bone width={172} height={22}/><Bone width="56%" height={15}/></div><div className="overview-grid" aria-hidden="true">{Array.from({length:5},(_,n)=><article className="department-card" key={n}><div className="department-heading"><Bone width={42} height={42}/><div className="sk-lines sk-grow"><Bone width="72%" height={19}/><Bone width="90%" height={13}/></div></div><div className="department-numbers">{Array.from({length:3},(_,j)=><div className="sk-lines" key={j}><Bone width="66%" height={12}/><Bone width="38%" height={23}/></div>)}</div><Bone width={115} height={15}/></article>)}</div></>:<section className="workspace-insight" aria-hidden="true"><div><Bone width={164} height={13}/><div className="distribution">{statuses.map((s,j)=><div key={s} className="sk-distribution"><Bone width="82%" height={13}/><Bone width={100-j%3*13+'%'} height={9} round/><Bone width={23} height={13}/></div>)}</div></div><div className="assignment-card sk-assignment"><Bone width="80%" height={13}/><Bone width="34%" height={30}/><Bone width="92%" height={14}/><Bone width={146} height={36}/></div></section>}
 </div>;
}
export function TimelineSkeleton({rows=4,label='Loading history'}){
 return <div className="audit-timeline" role="status" aria-label={local(label)} aria-busy="true">{Array.from({length:rows},(_,n)=><article key={n} className="audit-event" aria-hidden="true"><Bone width={36} height={36}/><div className="audit-content sk-lines"><div className="sk-actions"><Bone width="48%" height={16}/><Bone width={95} height={22} round/></div><div className="sk-actions"><Bone width={90} height={12}/><Bone width={112} height={12}/></div><Bone width={138} height={13}/><Bone width={100} height={12}/></div></article>)}</div>
}
export function SessionSkeleton(){return <div className="sk-lines sk-session" role="status" aria-label={local("Loading session information")} aria-busy="true"><Bone width="92%" height={15}/><Bone width="56%" height={14}/><Bone width={168} height={38}/></div>}
export function ReportSkeleton({kind='import',columns}){return <section className="panel pad transfer-full sk-report" role="status" aria-label={local("Loading report")} aria-busy="true"><div className="sk-lines"><Bone width={120} height={12}/><Bone width="48%" height={24}/><Bone width="83%" height={14}/></div>{kind==='import'&&<div className="import-counts" aria-hidden="true">{Array.from({length:5},(_,j)=><div key={j} className="sk-count-card sk-lines"><Bone width="75%" height={12}/><Bone width="42%" height={24}/></div>)}</div>}<SkeletonTable columns={columns||['text','double','text','pill','text']} rows={4}/></section>}
