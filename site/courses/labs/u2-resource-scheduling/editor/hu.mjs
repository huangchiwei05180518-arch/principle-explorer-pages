import {normalizeProject,timeWindows} from '../scheduler.mjs';
// Unit-time jobs and identical execution units. Tree/forest-shaped precedence
// is separated from the general-DAG priority heuristic.
export function scheduleHu(ops,units){
 if(!Number.isInteger(units)||units<1||units>4)throw Error('同型運算單元請填 1 到 4 顆。');
 const normalized=normalizeProject(ops);
 const {windows}=timeWindows(normalized);
 if(windows.some(w=>w.duration!==1))throw Error('Hu 逐拍檢視要求每筆運算只占 1 拍；多拍請改用資源受限排程。');
 const order=new Map(windows.map((w,i)=>[w.id,i]));
 const jobs=new Map(windows.map(w=>[w.id,w]));
 const priorities=new Map();
 function height(id){
  if(!priorities.has(id))priorities.set(id,1+Math.max(0,...jobs.get(id).next.map(height)));
  return priorities.get(id);
 }
 for(const w of windows)height(w.id);
 const ranked=[...windows].sort((a,b)=>height(b.id)-height(a.id)||order.get(a.id)-order.get(b.id));
 const started=new Map(),cycles=[];
 while(started.size<windows.length){
  const beat=cycles.length+1;
  const ready=ranked.filter(w=>!started.has(w.id)&&w.deps.every(d=>started.has(d)));
  const chosen=ready.slice(0,units),waiting=ready.slice(units);
  if(!chosen.length)throw Error('沒有可執行的運算。');
  for(const w of chosen)started.set(w.id,beat);
  cycles.push({beat,ready:ready.map(w=>w.id),chosen:chosen.map(w=>w.id),waiting:waiting.map(w=>w.id)});
 }
 return {units,priorities:Object.fromEntries(priorities),beats:Object.fromEntries(started),cycles,guaranteedTreeShape:windows.every(w=>w.next.length<=1)};
}
