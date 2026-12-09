// Tie breaks only determine how equivalent requests appear in the lesson.
export const jobs = [
  {id:'long',name:'長場',s:0,f:11}, {id:'a',name:'甲',s:1,f:4},
  {id:'short',name:'短場',s:3,f:5}, {id:'b',name:'乙',s:4,f:7},
  {id:'c',name:'丙',s:7,f:10}
];
export const interval=j=>'['+j.s+', '+j.f+')';
const endOrder=(a,b)=>a.f-b.f || a.s-b.s;
const cmp={
  finish:endOrder, start:(a,b)=>a.s-b.s || a.f-b.f,
  duration:(a,b)=>(a.f-a.s)-(b.f-b.s) || endOrder(a,b)
};
export function ordering(input,rule){return [...input].sort(cmp[rule]);}
export function compatible(j,k){return j.f<=k.s || k.f<=j.s;}
// One-pass constant state except the output. No later interval can precede an accepted one.
export function earliestFinish(input){
  let last=-Infinity;const answer=[];
  for(const j of ordering(input,'finish'))if(j.s>=last){answer.push(j);last=j.f;}
  return answer;
}
// The comparison lab also simulates NON-chronological choices (e.g. shortest);
// it must accept insertions before as well as after selected requests.
export function simulate(input,rule){
  const kept=[], decisions=[];
  for(const job of ordering(input,rule)){
    const conflicts=kept.filter(other=>!compatible(job,other));
    decisions.push({job,conflicts});
    if(!conflicts.length)kept.push(job);
  }
  return decisions;
}
