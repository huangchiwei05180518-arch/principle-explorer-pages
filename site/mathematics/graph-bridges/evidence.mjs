import {key,route} from './model.mjs';
// The answer is a set, not a click order.
export function checkReach(vs,es,chosen,from='A'){
 const can=vs.filter(v=>route(vs,es,from,v).length),set=new Set(chosen);
 if(!set.size)return 'blank';if(!set.has(from))return 'origin';
 if([...set].some(v=>!can.includes(v)))return 'too-far';
 return can.some(v=>!set.has(v))?'missing':'ok';
}
// Validate the learner's evidence itself, never equality to a precomputed example.
export function nextStep(closed,es,walk,v){
 if(!walk.length)return [...closed].includes(v)?'ok':'start';
 return es.includes(key(walk.at(-1),v))?'ok':'blocked';
}
export function checkWalk(closed,es,walk){
 if(!walk.length)return 'blank';if(![...closed].includes(walk[0]))return 'start';
 if(walk.slice(1).some((v,i)=>!es.includes(key(v,walk[i]))))return 'blocked';
 if(walk[0]===walk.at(-1)||![...closed].includes(walk.at(-1)))return 'end';
 return 'ok';
}
