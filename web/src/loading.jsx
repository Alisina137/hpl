import React from 'react';
export function Spinner({size='normal'}){
 return <span aria-hidden="true" className={'app-spinner app-spinner-'+size}/>;
}
export function BusyLabel({busy,children,label='Working…'}){
 return busy?<span className="busy-label" role="status"><Spinner size="small"/><span>{label}</span></span>:children;
}
export function Loading({label='Loading data…',compact=false,screen=false}){
 return <div role="status" aria-live="polite" className={'app-loading'+(compact?' app-loading-compact':'')+(screen?' app-loading-screen':'')}><span className="loading-emblem"><Spinner size={compact?'normal':'large'}/></span><span className="loading-copy">{label}</span></div>;
}
