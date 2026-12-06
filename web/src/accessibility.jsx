import {useLayoutEffect,useEffect,useRef,useState} from 'react';
const selector='button:not([disabled]),a[href],input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"]),[contenteditable="true"]';
function available(element){return element instanceof HTMLElement&&element.isConnected&&!element.closest('[inert],[hidden],[aria-hidden=true]')&&element.getClientRects().length>0&&getComputedStyle(element).visibility!=='hidden'&&!element.matches(':disabled')}
function tabbable(root){return Array.from(root.querySelectorAll(selector)).filter(e=>available(e)&&e.tabIndex>=0)}
const stack=[];
export function useModalFocus(active,onClose){
 const ref=useRef(null),closeRef=useRef(onClose);closeRef.current=onClose;
 useLayoutEffect(()=>{
  if(!active||!ref.current)return;
  const root=ref.current,previous=document.activeElement,changed=[],token={root};stack.push(token);
  const previousOverflow=document.body.style.overflow;document.body.style.overflow='hidden';
  // Hide everything outside the modal, not just the immediate sibling.
  for(let node=root;node&&node!==document.body;node=node.parentElement){
   for(const sibling of node.parentElement?.children||[]){
    if(sibling===node||sibling.matches('script,style,[data-dialog-backdrop]'))continue;
    if(!sibling.inert){sibling.inert=true;changed.push(sibling)}
   }
  }
  const top=()=>stack.at(-1)===token;
  const focusStart=()=>{const heading=root.querySelector('[data-dialog-heading]');(heading||tabbable(root)[0]||root).focus({preventScroll:true})};
  focusStart();
  const onKey=event=>{
   if(!top())return;
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();closeRef.current?.();return}
   if(event.key!=='Tab')return;
   const nodes=tabbable(root),first=nodes[0],last=nodes.at(-1),current=document.activeElement;
   if(!first){event.preventDefault();root.focus();return}
   if(!nodes.includes(current)){event.preventDefault();(event.shiftKey?last:first).focus();return}
   if(event.shiftKey&&current===first){event.preventDefault();last.focus()}
   else if(!event.shiftKey&&current===last){event.preventDefault();first.focus()}
  };
  const onFocus=event=>{if(top()&&!root.contains(event.target))focusStart()};
  document.addEventListener('keydown',onKey,true);document.addEventListener('focusin',onFocus,true);
  return()=>{
   document.removeEventListener('keydown',onKey,true);document.removeEventListener('focusin',onFocus,true);
   stack.splice(stack.indexOf(token),1);for(const element of changed)element.inert=false;
   document.body.style.overflow=previousOverflow;
   requestAnimationFrame(()=>{if(stack.length){const next=stack.at(-1).root;if(next.contains(previous)&&available(previous))previous.focus({preventScroll:true});return}
    // A user may have already moved focus after closing; never steal that focus.
    if(available(document.activeElement)&&document.activeElement!==document.body&&document.activeElement!==document.documentElement&&!root.contains(document.activeElement))return;
    if(available(previous))previous.focus({preventScroll:true});
    else document.getElementById('main-content')?.focus({preventScroll:true});
   });
  };
 },[active]);
 return ref;
}
export function useCompactNavigation(){
 const [compact,setCompact]=useState(()=>window.matchMedia('(max-width: 1024px)').matches);
 useEffect(()=>{const query=window.matchMedia('(max-width: 1024px)'),change=()=>setCompact(query.matches);query.addEventListener('change',change);return()=>query.removeEventListener('change',change)},[]);
 return compact;
}
