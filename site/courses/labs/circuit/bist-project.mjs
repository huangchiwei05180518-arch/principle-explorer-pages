import {gateModel} from './project.mjs?v=u7-4bit-1';
import {simulator,knownDifference} from '../../../vlsi-test/circuit-editor/engine.mjs';
import {lectureLfsr} from '../workspace/bist.mjs';
const bit=v=>v===0||v===1;
export function misrStep(q,input){
 if(!Array.isArray(q)||q.length!==4||!q.every(bit)||!Array.isArray(input)||input.length!==4||!input.every(bit))throw Error('MISR 每拍需要四個已知位元。');
 const [a,b,c,d]=q;
 return [input[0]^d,input[1]^a,input[2]^b,input[3]^c^d];
}
export function workbenchBist(project,{seed,tap,inputs,outputs,cycles,fault=null}){
 if(typeof seed!=='string'||!/^[01]{4}$/.test(seed)||seed==='0000'||![2,3].includes(tap))throw Error('請填四位非零 LFSR 種子，以及 Q2 或 Q3 回授。');
 if(!Number.isInteger(cycles)||cycles<1||cycles>15)throw Error('請指定 1 至 15 拍。');
 const model=gateModel(project);
 const inputIds=new Set(model.ins.map(n=>n.id));
 const check=(arr,known)=>Array.isArray(arr)&&arr.length===4&&arr.every(id=>id===null||known.has(id))&&
  new Set(arr.filter(x=>x!==null)).size===arr.filter(x=>x!==null).length&&arr.some(x=>x!==null);
 if(!check(inputs,inputIds)||!check(outputs,model.ref))throw Error('請選至少一個有效的輸入及觀測訊號，各欄不可重複。');
 if(fault&&(!model.ref.has(fault.site)||!bit(fault.bit)||project.nodes.find(n=>n.id===fault.site).type==='OUTPUT'))throw Error('故障須掛在有效的來源網線，值為 0 或 1。');
 const table=lectureLfsr(seed,tap),period=table.length-1;
 // Deliberately limit a run to a single period; wrap would repeat PRPG states (projected vectors can repeat earlier).
 if(cycles>period)throw Error('本種子與回授的週期是 '+period+' 拍，請縮短以免重複 LFSR 狀態。');
 const evaluate=simulator(model.nodes,fault?{id:model.ref.get(fault.site),value:fault.bit}:null);
 let g=[0,0,0,0],f=[0,0,0,0];
 const trace=table.slice(0,cycles).map((pattern,i)=>{
  const vector=model.ins.map(({id})=>inputs.includes(id)?Number(pattern[inputs.indexOf(id)]):project.bits[id]);
  const result=evaluate(vector),read=map=>outputs.map(id=>id===null?0:map.get(model.ref.get(id)));
  const good=read(result.good),faulty=read(result.faulty),difference=good.some((v,j)=>knownDifference(v,faulty[j]));
  g=misrStep(g,good);f=misrStep(f,faulty);
  return {cycle:i+1,pattern,vector,good,faulty,difference,signatureGood:g,signatureFaulty:f};
 });
 const signatureGood=g.join(''),signatureFaulty=f.join(''),anyDifference=trace.some(t=>t.difference);
 return {period,inputOrder:model.ins.map(n=>n.id),trace,signatureGood,signatureFaulty,anyDifference,
  alias:anyDifference&&signatureGood===signatureFaulty};
}
