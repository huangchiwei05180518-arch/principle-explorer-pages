// CS5140 L02 p.27: operation IDs are labels, not timing.
// References are numbers; textual operands (including literal "3") are not nodes.
export const ops=[
 {id:1,op:'×',in:['3','x']},
 {id:2,op:'×',in:['u','dx']},
 {id:3,op:'×',in:[1,2]},
 {id:4,op:'−',in:['u',3]},
 {id:5,op:'−',in:[4,7],out:'u1'},
 {id:6,op:'×',in:['3','y']},
 {id:7,op:'×',in:[6,'dx']},
 {id:8,op:'×',in:['u','dx']},
 {id:9,op:'+',in:['y',8],out:'y1'},
 {id:10,op:'+',in:['x','dx'],out:'x1'},
 {id:11,op:'<',in:[10,'a'],out:'c'}
];
export const deps=ops.flatMap(({id,in:inputs})=>inputs.filter(x=>typeof x==='number').map(x=>[x,id]));
export const starts=ops.filter(o=>!deps.some(([,b])=>b===o.id)).map(o=>o.id);
export const ends=ops.filter(o=>!deps.some(([a])=>a===o.id)).map(o=>o.id);
export const sequenceEdges=[...starts.map(x=>['0',x]),...ends.map(x=>[x,'n'])];
export function ready(ids){
 const done=new Set(ids);return ops.filter(o=>!done.has(o.id)&&o.in.every(x=>typeof x!=='number'||done.has(x))).map(o=>o.id);
}
export function runOrder(order){
 const seen=[];
 for(const id of order){if(!ready(seen).includes(id))return {ok:false,stopped:id,ready:ready(seen)};seen.push(id)}
 return {ok:seen.length===ops.length,done:seen,ready:ready(seen)};
}
