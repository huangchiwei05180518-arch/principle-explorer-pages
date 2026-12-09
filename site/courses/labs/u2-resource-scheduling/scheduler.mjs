// Shared deterministic list scheduler. Dependencies are available on the cycle after writeback.
const kinds=['ADD','MUL'];
export function scheduleDAG(ops, counts, mode){
 if(!Array.isArray(ops)||ops.length<1||ops.length>32)throw Error('請填 1 至 32 筆運算。');
 const ids=new Set();
 for(const op of ops){
   if(typeof op.id!=='string'||!/^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(op.id)||ids.has(op.id))throw Error('運算名稱不合法或重複：'+op.id);
   ids.add(op.id);
   if(!kinds.includes(op.kind)||!Number.isInteger(op.duration)||op.duration<1||op.duration>8)
     throw Error('每筆運算只能是加法或乘法，且占用 1 至 8 拍。');
 }
 const resources=Object.entries(counts).flatMap(([kind,count])=>{
   if(!kinds.includes(kind)||!Number.isInteger(count)||count<0||count>4)throw Error('每種運算單元的數量須為 0 至 4。');
   return Array.from({length:count},(_,i)=>({kind,unit:i+1}));
 });
 for(const op of ops){
   if(!Array.isArray(op.deps)||op.deps.some(id=>!ids.has(id)))throw Error(op.id+' 用到了不存在的運算。');
   if(!resources.some(r=>r.kind===op.kind))throw Error(op.id+' 需要 '+(op.kind==='ADD'?'加法器':'乘法器')+'，目前沒有可用的單元。');
 }
 const jobs=new Map(),cycles=[];
 for(let beat=1;jobs.size<ops.length||[...jobs.values()].some(op=>op.finish>=beat);beat++){
   const ready=ops.filter(op=>!jobs.has(op.id)&&op.deps.every(id=>jobs.get(id)?.finish<beat));
   const continuing=[...jobs.values()].filter(op=>op.finish>=beat);
   const occupied=new Set(continuing.map(op=>op.kind+op.unit)),started=[];
   if(!ready.length&&!continuing.length) throw Error('運算彼此相依成圈，沒有下一步可以安排。');
   for(const op of ready){
     const unit=resources.find(r=>r.kind===op.kind&&!occupied.has(r.kind+r.unit));
     if(!unit)continue;
     const job={...op,unit:unit.unit,cycle:beat,finish:beat+op.duration-1};
     jobs.set(op.id,job);started.push(job);occupied.add(job.kind+job.unit);
   }
   cycles.push({beat,ready,continuing,started,running:[...continuing,...started],waiting:ready.filter(op=>!jobs.has(op.id))});
 }
 return {jobs,cycles,resources,mode};
}

export function normalizeProject(ops){
 if(!Array.isArray(ops))throw Error('請填寫運算。');
 const namedInputs=new Map(),opIds=new Set(ops.map(o=>o.id));
 return ops.map(op=>{
   if(!['ADD','MUL','SUB','LT'].includes(op.kind))throw Error('未知的運算種類。');
   const inputs=[op.left,op.right].map(value=>{
     const s=String(value??'').trim();
     const named=s.match(/^([A-Za-z][A-Za-z0-9_]{0,10})=(-?\d+)$/);
     if(named){
       const [,input,raw]=named,n=Number(raw);
       if(!Number.isSafeInteger(n))throw Error('數值超過可精確計算的範圍。');
       if(opIds.has(input))throw Error('具名輸入 '+input+' 與運算重名。');
       if(namedInputs.has(input)&&namedInputs.get(input)!==n)throw Error('同一具名輸入 '+input+' 必須使用同一數值。');
       namedInputs.set(input,n);return {literal:n,input};
     }
     if(/^-?\d+$/.test(s)){
       const n=Number(s);if(!Number.isSafeInteger(n))throw Error('數值超過可精確計算的範圍。');return {literal:n};
     }
     if(typeof op.id!=='string'||!/^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(s))throw Error(op.id+' 的輸入請填整數、具名值（如 x=15）或運算名稱。');
     return {ref:s};
   });
   return {id:op.id,kind:op.kind==='SUB'||op.kind==='LT'?'ADD':op.kind,operator:op.kind,duration:op.duration,inputs,deps:[...new Set(inputs.flatMap(x=>x.ref?[x.ref]:[]))]};
 });
}
export function calculate(ops,counts){
 const trace=scheduleDAG(normalizeProject(ops),counts,'project'), results=new Map();
 const steps=trace.cycles.map(cycle=>{
   const writeback=[];
   const busy=cycle.running.map(j=>{
     const operands=j.inputs.map(x=>x.ref?results.get(x.ref):x.literal);
     const [a,b]=operands;
     const value=j.operator==='ADD'?a+b:j.operator==='SUB'?a-b:j.operator==='LT'?Number(a<b):a*b;
     if(!Number.isSafeInteger(value))throw Error(j.id+' 的結果超過可精確計算的範圍。');
     const row={op:j.id,kind:j.kind,operator:j.operator,unit:j.unit,inputs:j.inputs.map(x=>x.ref?'R_'+x.ref:x.input??String(x.literal)),cycle:j.cycle,finish:j.finish,writeEnable:j.finish===cycle.beat};
     if(row.writeEnable){results.set(j.id,value);writeback.push({register:'R_'+j.id,value});}
     return row;
   });
   return {beat:cycle.beat,busy,writeback};
 });
 return {resources:trace.resources,steps};
}

// Resource-free windows, on the same operation IDs, durations, and predecessor graph.
export function timeWindows(ops, requestedHorizon){
 if(!Array.isArray(ops)||!ops.length||ops.length>32)throw Error('請填 1 至 32 筆運算。');
 const idPattern=/^[A-Za-z][A-Za-z0-9_]{0,15}$/;
 const nodes=new Map();
 for(const o of ops){
  if(!o||typeof o.id!=='string'||!idPattern.test(o.id)||nodes.has(o.id))throw Error('運算名稱不合法或重複。');
  if(!Number.isInteger(o.duration)||o.duration<1||o.duration>8||!Array.isArray(o.deps)||new Set(o.deps).size!==o.deps.length)throw Error(o.id+' 的拍數或依賴不合法。');
  nodes.set(o.id,{...o,next:[]});
 }
 for(const o of nodes.values()){
  for(const name of o.deps){
   if(!nodes.has(name))throw Error(o.id+' 用到了不存在的運算 '+name+'。');
   nodes.get(name).next.push(o.id);
  }
 }
 const done=new Set(), active=new Set(), ordered=[];
 function walk(o){
  if(active.has(o.id))throw Error('運算彼此相依成圈，無法排程。');
  if(done.has(o.id))return;
  active.add(o.id);
  o.deps.forEach(id=>walk(nodes.get(id)));
  o.early=Math.max(1,...o.deps.map(id=>{const p=nodes.get(id);return p.early+p.duration;}));
  active.delete(o.id);done.add(o.id);ordered.push(o);
 }
 nodes.forEach(walk);
 const minimum=Math.max(...ordered.map(o=>o.early+o.duration-1));
 const horizon=requestedHorizon??minimum;
 if(!Number.isInteger(horizon)||horizon<minimum||horizon>256)throw Error('完成期限須為 '+minimum+' 到 256 拍的整數。');
 for(let i=ordered.length-1;i>=0;i--){
  const o=ordered[i];
  o.late=Math.min(horizon+1,...o.next.map(id=>nodes.get(id).late))-o.duration;
 }
 return {minimum,horizon,windows:[...nodes.values()].map(o=>({
  id:o.id,duration:o.duration,deps:[...o.deps],next:[...o.next],early:o.early,late:o.late,slack:o.late-o.early
 }))};
}
