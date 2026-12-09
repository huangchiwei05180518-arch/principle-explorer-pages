// Derive control from the SAME scheduled operations; no second binding/scheduling pass.
export const controlExample=[
 ['A','ADD','x=15','y=15','1'],['B','ADD','z=15','w=15','1'],['C','ADD','A','B','1']
];
const key=x=>x.kind+x.unit;
export function sharedBinding(data){
 const units=data.resources.map(r=>({...r,key:key(r),members:[]}));
 const byKey=new Map(units.map(r=>[r.key,r]));
 for(const step of data.steps)for(const j of step.busy){
  const unit=byKey.get(key(j));
  if(j.cycle===step.beat)unit.members.push({op:j.op,operator:j.operator,inputs:[...j.inputs],select:unit.members.length});
 }
 for(const u of units)u.bits=Math.max(1,Math.ceil(Math.log2(Math.max(1,u.members.length))));
 const steps=data.steps.map(step=>{
  const unitsNow=units.map(u=>{
   const job=step.busy.find(j=>key(j)===u.key);
   if(!job)return {key:u.key,op:null,select:null,sel:null,phase:'idle',register:null,writeEnable:false};
   const membership=u.members.find(member=>member.op===job.op),sel=membership.select.toString(2).padStart(u.bits,'0');
   return {key:u.key,op:job.op,select:membership.select,sel,phase:job.cycle===step.beat?'start':'hold',
    inputs:[...membership.inputs],operator:job.operator,register:'R_'+job.op,writeEnable:job.writeEnable};
  });
  return {beat:step.beat,units:unitsNow,writeback:step.writeback.map(o=>({...o}))};
 });
 return {units,steps};
}
