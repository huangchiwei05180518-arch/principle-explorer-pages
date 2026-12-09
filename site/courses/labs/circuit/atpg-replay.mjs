import {muxBranchExample} from '../../../vlsi-test/circuit-editor/engine.mjs';
import {schematic} from '../../../vlsi-test/circuit-editor/schematic.mjs';
import {logicRun} from './project.mjs?v=u7-4bit-1';
import {frame as historic} from '../workspace/atpg.mjs';

const original=muxBranchExample();
export function atpgProject(){
 return {version:1,title:'教材 ATPG：MUX 的 A→U 分支固定為 0',
  nodes:original.nodes.map(({id,kind,label,inputs})=>({id,type:kind,name:id==='n7'?'Y 內部':label,pins:[...inputs]})),
  bits:{...original.values},stimulus:'n1',load:20};
}
const pristine=JSON.stringify(atpgProject().nodes);
const allowStep=(value,size)=>{
 const i=Number(value);
 return Number.isInteger(i)&&i>=0&&i<size?i:0;
};
function layout(nodes){
 const rank=new Map(),used=new Map();
 return nodes.map(node=>{
  const depth=node.inputs.length?1+Math.max(...node.inputs.map(id=>rank.get(id))):0, row=used.get(depth)??0;
  rank.set(node.id,depth);used.set(depth,row+1);
  return {...node,x:20+depth*148,y:20+row*74};
 });
}
const split=(figure)=>({
 view:figure.match(/viewBox="([^"]+)"/)?.[1]??'0 0 640 360',
 elements:figure.slice(figure.indexOf('>')+1,-6).replace(/<title>[^<]*<\/title>/,'')
});
export function replay(project,site,value,pin){
 const result=logicRun(project,site,value,pin),{fault,frames}=result;
 const isOriginal=site==='n5'&&value===0&&pin===1&&JSON.stringify(project.nodes)===pristine;
 const coordinates=isOriginal?original.nodes:layout(result.nodes);
 const back=frames.findIndex(f=>f.kind==='backtrack');
 const graphic=step=>schematic({nodes:coordinates,fault,result:frames[allowStep(step,frames.length)].run,showInternalValues:false});
 function compare(){
  if(back<1)return null;
  if(isOriginal)return historic({step:back}).exports[1].content();
  const combined=[graphic(back-1),graphic(back)].map((src,j)=>{
   const {view,elements}=split(src);
   return '<text x="'+(j*620+13)+'" y="30" font-size="20" fill="#25413b">'+(j?'回溯後':'回溯前')+'</text><svg x="'+(j*620+8)+'" y="40" width="604" height="360" viewBox="'+view+'">'+elements+'</svg>';
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1240 412" role="img" aria-label="第一次回溯的前後對照">'+combined+'</svg>';
 }
 return {result,frames,back,isOriginal,graphic,compare,step:step=>allowStep(step,frames.length),
  sourceJSON:isOriginal?historic({step:0}).exports[2].content():null};
}
