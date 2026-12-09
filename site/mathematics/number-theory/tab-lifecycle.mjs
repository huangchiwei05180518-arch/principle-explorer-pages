import {clean,key} from './review-route.mjs';
// Always merge one case against current storage, never an older document's closed-over ledger.
export function createTabStore(initialStorage,onUnavailable=()=>{}){
 let st=initialStorage;
 function unavailable(){if(st){st=null;onUnavailable()}return null}
 function read(){if(!st)return null;try{const raw=st.getItem(key);if(!raw)return {};try{return clean(JSON.parse(raw))}catch{return {}}}catch{return unavailable()}}
 function set(id,row){const latest=read();if(latest===null)return;const safe=clean({[id]:row});if(safe[id])latest[id]=safe[id];else delete latest[id];
 try{if(Object.keys(latest).length)st.setItem(key,JSON.stringify(latest));else st.removeItem(key)}catch{unavailable()}}
 return {read,set,available:()=>!!st};
}
// A module may start just after load, or before its first pageshow. Deduplicate the normal initial event.
// Restored documents must reconcile even when they had already handled their original first pageshow.
export function createShowGate({frame,read,apply,finish}){
 let first=false,pending=false,cached=false;
 return function show(persisted=false){
  if(!persisted&&first)return;first=true;cached=cached||persisted;if(pending)return;pending=true;
  frame(()=>{const wasCached=cached;cached=false;pending=false;const current=read();if(current!==null)apply(current,wasCached);finish(current)});
 };
}
