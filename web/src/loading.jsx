import React from 'react';
export function Spinner({size='normal'}){
 return <span aria-hidden="true" className={'app-spinner app-spinner-'+size}/>;
}
export function BusyLabel({busy,children,label='Working…'}){
 return busy?<span className="busy-label" role="status" aria-label={label}><Spinner size="small"/></span>:children;
}
export function Loading({label='Loading data…',compact=false,screen=false}){
 return <div role="status" aria-label={label} aria-live="polite" className={'app-loading'+(compact?' app-loading-compact':'')+(screen?' app-loading-screen':'')}><Spinner size={compact?'normal':'large'}/></div>;
}
