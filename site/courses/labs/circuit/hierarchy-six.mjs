import {compileModules} from './hierarchy-core.mjs';
const bits=(k,w)=>Array.from({length:w},(_,i)=>k+i);
const fa={inputs:['a','b','c'],nodes:[
 {id:'p',op:'XOR',pins:['a','b']},{id:'g',op:'AND',pins:['a','b']},
 {id:'h',op:'AND',pins:['p','c']},{id:'s',op:'XOR',pins:['p','c']},
 {id:'k',op:'OR',pins:['g','h']}
],outputs:{s:'s',k:'k'}};
function csa(w) {
 const nodes=Array.from({length:w},(_,i)=>({id:'col'+i,module:'fa',bind:{a:'a'+i,b:'b'+i,c:'c'+i}}));
 return {inputs:['a','b','c'].flatMap(k=>bits(k,w)),nodes,
 outputs:Object.fromEntries(['s','k'].flatMap(k=>bits(k,w).map((p,i)=>[p,'col'+i+'.'+k])))};
}
function cpa(w){
 const nodes=[{id:'zero',op:'ZERO',pins:[]}],outputs={};
 let cin='zero';
 for(let i=0;i<w;i++){
  nodes.push({id:'col'+i,module:'fa',bind:{a:'a'+i,b:'b'+i,c:cin}});
  outputs['s'+i]='col'+i+'.s';
  cin='col'+i+'.k';
 }
 outputs['s'+w]=cin;
 return {inputs:['a','b'].flatMap(k=>bits(k,w)),nodes,outputs};
}
const letter=['a','b','c','d','e','f'];
export function sixRowsModules(){
 const inputs=letter.flatMap(k=>bits(k,4));
 const nodes=[{id:'zero',op:'ZERO',pins:[]}];
 const from=(k,i)=>i>=0&&i<4?k+i:'zero';
 const source=(stage,kind,w)=>(i)=>{
  const j=kind==='k'?i-1:i;
  return j>=0&&j<w?stage+'.'+kind+j:'zero';
 };
 function inst(id,module,width,sourceFns){
  nodes.push({id,module,bind:Object.fromEntries(sourceFns.flatMap((f,line)=>bits(letter[line],width).map((k,i)=>[k,f(i)])))});
 }
 const pass=(k)=>i=>from(k,i);
 inst('left','csa4',4,['a','b','c'].map(pass));
 inst('right','csa4',4,['d','e','f'].map(pass));
 inst('third','csa5',5,[source('left','s',4),source('right','s',4),source('right','k',4)]);
 inst('fourth','csa6',6,[source('left','k',4),source('third','s',5),source('third','k',5)]);
 inst('final','cpa7',7,[source('fourth','s',6),source('fourth','k',6)]);
 return {tree:{inputs,nodes,outputs:Object.fromEntries(bits('s',8).map(k=>[k,'final.'+k]))},
  fa:structuredClone(fa),csa4:csa(4),csa5:csa(5),csa6:csa(6),cpa7:cpa(7)};
}
export function solveSixRows(values,modules=sixRowsModules()){
 if(!Array.isArray(values)||values.length!==6||!values.every(x=>Number.isInteger(x)&&x>=0&&x<16))throw Error('請輸入六列四位元數值。');
 const graph=compileModules(modules,'tree');
 const result=graph.evaluate(Object.fromEntries(letter.flatMap((k,j)=>bits(k,4).map((p,i)=>[p,(values[j]>>i)&1]))));
 const word=(o,k,w)=>bits(k,w).reduce((a,y,i)=>a+(o[y]<<i),0);
 const rows=(stage,w)=>{
  const out=result.scope('tree/'+stage).outputs;
  return {sumRow:word(out,'s',w),carryRow:word(out,'k',w),shifted:word(out,'k',w)<<1};
 };
 return {measure:graph.measure,left:rows('left',4),right:rows('right',4),third:rows('third',5),fourth:rows('fourth',6),total:word(result.outputs,'s',8),scope:result.scope};
}
