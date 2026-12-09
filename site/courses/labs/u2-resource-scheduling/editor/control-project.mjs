import {calculate} from '../scheduler.mjs';
import {sharedBinding} from './binding-trace.mjs';
export const maxBytes=16384;
const type='u2-control-project';
const bad=()=>{throw Error('不是可重開的 U2 控制專案，或檔案結構不正確。舊結果 JSON 不是專案檔。');};
const object=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const range=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export function verifyControlProject(p){
 if(!object(p,['type','version','ops','counts','focus'])||p.type!==type||p.version!==1||
 !Array.isArray(p.ops)||!range(p.ops.length,1,32)||!object(p.counts,['ADD','MUL'])||
 !Object.values(p.counts).every(n=>range(n,0,4))||!object(p.focus,['beat','op','view']))bad();
 for(const op of p.ops)if(!object(op,['id','kind','left','right','duration'])||
 typeof op.id!=='string'||!['ADD','MUL','SUB','LT'].includes(op.kind)||!range(op.duration,1,8)||
 ![op.left,op.right].every(x=>typeof x==='string'&&x.length>0&&x.length<=24&&x.trim()===x))bad();
 const {beat,op,view}=p.focus;
 if(!['timing','wiring','schedule'].includes(view)||(op!==null&&!p.ops.some(o=>o.id===op)))bad();
 const ops=p.ops.map(o=>({...o})),counts={ADD:p.counts.ADD,MUL:p.counts.MUL};
 const data=calculate(ops,counts);
 if(!range(beat,1,data.steps.length))bad();
 return {project:{type,version:1,ops,counts,focus:{view,beat,op}},data,control:sharedBinding(data)};
}
export function decodeControlProject(text){
 if(typeof text!=='string'||new TextEncoder().encode(text).length>maxBytes)bad();
 let parsed;try{parsed=JSON.parse(text);}catch{bad();}
 return verifyControlProject(parsed);
}
export function encodeControlProject({ops,counts},focus){
 return JSON.stringify(verifyControlProject({type,version:1,ops,counts,focus}).project,null,2);
}
