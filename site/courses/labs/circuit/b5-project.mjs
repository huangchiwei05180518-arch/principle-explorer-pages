import {logicRun,preset} from './project.mjs?v=u7-4bit-1';
export const b5Lesson='b5-editable-array';
export const groups={A:['a0','a1'],B:['b0','b1'],P:['y0','y1','y2','y3']};
export const signals=['p00','p01','p10','p11','s1','c1','s2','c2'];
const initial=preset('mult').nodes;
export function b5Project(){return preset('mult');}
export function setOperand(p,key,value){
 if(!['A','B'].includes(key)||!Number.isInteger(value)||value<0||value>3)throw Error('運算元須介於 0 到 3。');
 const ids=groups[key];
 if(!ids.every(id=>p.nodes.some(n=>n.id===id&&n.type==='INPUT')))throw Error('找不到這組輸入端。');
 ids.forEach((id,i)=>{p.bits[id]=(value>>i)&1;});
}
const word=(ids,read)=>{
 const values=ids.map(read);
 return values.every(v=>v===0||v===1)?values.reduce((a,b,i)=>a+(b<<i),0):null;
};
export function observeArray(p){
 const byId=new Map(p.nodes.map(n=>[n.id,n]));
 const has=(id,type)=>byId.get(id)?.type===type;
 const A=word(groups.A,id=>has(id,'INPUT')?p.bits[id]:null);
 const B=word(groups.B,id=>has(id,'INPUT')?p.bits[id]:null);
 const canonical=p.nodes.length===initial.length&&initial.every(n=>has(n.id,n.type)&&n.pins.every((src,i)=>byId.get(n.id).pins[i]===src));
 let P=null, internal={}, reason=null;
 try{
   const run=logicRun(p);
   const read=id=>run.current.good.get(run.ref.get(id));
   P=word(groups.P,id=>has(id,'OUTPUT')?read(id):null);
   internal=Object.fromEntries(signals.map(id=>[id,read(id)]));
   if(P===null)reason='缺少原本的 Y0 至 Y3 輸出端。';
 }catch(error){reason=error.message;}
 return {A,B,P,canonical,internal,reason};
}
