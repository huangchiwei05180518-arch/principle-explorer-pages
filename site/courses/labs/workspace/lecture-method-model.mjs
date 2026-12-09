import {lectureOperations as ops} from './lecture-schedule.mjs';

const byId=new Map(ops.map(op=>[op.id,op]));
const order=[...ops].sort((a,b)=>a.y-b.y||a.id-b.id);
const successors=new Map(ops.map(op=>[op.id,ops.filter(other=>other.deps.includes(op.id))]));
export const steps=[1,2,3,4];
export {ops,byId,successors};

export function windows(fixed=new Map(),deadline=4){
  const start=new Map(),end=new Map();
  for(const op of order){
    const first=1+Math.max(0,...op.deps.map(id=>start.get(id)));
    start.set(op.id,Math.max(first,fixed.get(op.id)??first));
  }
  for(const op of [...order].reverse()){
    const last=Math.min(deadline+1,...successors.get(op.id).map(next=>end.get(next.id)))-1;
    end.set(op.id,Math.min(last,fixed.get(op.id)??last));
  }
  if(ops.some(({id})=>start.get(id)>end.get(id))) return null;
  return new Map(ops.map(({id})=>[id,[start.get(id),end.get(id)]]));
}

export const reference=windows();
export const height=new Map();
for(const op of [...order].reverse()){
  height.set(op.id,1+Math.max(0,...successors.get(op.id).map(next=>height.get(next.id))));
}

export function hu(capacity){
  const done=new Map(),result=[];
  for(let step=1;done.size<ops.length;step++){
    const ready=ops.filter(op=>!done.has(op.id)&&op.deps.every(id=>done.has(id)))
      .sort((a,b)=>height.get(b.id)-height.get(a.id)||a.id-b.id);
    const chosen=ready.slice(0,capacity);
    for(const op of chosen) done.set(op.id,step);
    result.push({step,ready,chosen});
  }
  return {result,done};
}

function mass([first,last],step){
  return first<=step&&step<=last?1/(last-first+1):0;
}
function distribution(frame,kind){
  return steps.map(step=>ops.reduce((load,op)=>load+(op.kind===kind?mass(frame.get(op.id),step):0),0));
}

export function force(id,step){
  const after=windows(new Map([[id,step]]));
  if(!after) return null;
  const kinds=['mul','alu'];
  const beforeLoad=Object.fromEntries(kinds.map(kind=>[kind,distribution(reference,kind)]));
  const afterLoad=Object.fromEntries(kinds.map(kind=>[kind,distribution(after,kind)]));
  const changes=ops.flatMap(op=>{
    const before=reference.get(op.id),window=after.get(op.id);
    if(before.every((value,i)=>value===window[i])) return [];
    const delta=steps.map(current=>mass(window,current)-mass(before,current));
    const score=delta.reduce((sum,value,i)=>sum+beforeLoad[op.kind][i]*value,0);
    return [{id:op.id,before,window,delta,score}];
  });
  const self=changes.find(change=>change.id===id)?.score??0;
  const total=changes.reduce((sum,change)=>sum+change.score,0);
  return {after,beforeLoad,afterLoad,changes,self,total};
}

export function solveSchedule(mul,alu,deadline){
  const feasibleWindows=windows(new Map(),deadline);
  if(!feasibleWindows) return null;
  const assigned=new Map();
  const occupancy={mul:Array(deadline).fill(0),alu:Array(deadline).fill(0)};
  const limit={mul,alu};
  function visit(i){
    if(i===order.length) return true;
    const op=order[i];
    const [first,last]=feasibleWindows.get(op.id);
    const afterDeps=1+Math.max(0,...op.deps.map(id=>assigned.get(id)));
    for(let step=Math.max(first,afterDeps);step<=last;step++){
      if(occupancy[op.kind][step-1]>=limit[op.kind]) continue;
      assigned.set(op.id,step);
      occupancy[op.kind][step-1]++;
      if(visit(i+1)) return true;
      occupancy[op.kind][step-1]--;
      assigned.delete(op.id);
    }
    return false;
  }
  return visit(0)?{assigned,occupancy}:null;
}

export const solveFour=(mul,alu)=>solveSchedule(mul,alu,4);
