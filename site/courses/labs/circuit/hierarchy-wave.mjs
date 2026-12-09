import {probeAliases} from './hierarchy-topology.mjs';
// Shared analogue backend for the existing six-row tree. Not a flat editor project.
import {compileModules} from './hierarchy-core.mjs';
import {emitCmos} from './cmos-deck-shared.mjs';
import {waveData} from './project.mjs';
const cap={gates:144,inputs:24,outputBits:8,mos:1400,probes:4};
const cost=Object.freeze({ZERO:0,NOT:2,BUF:4,AND:6,OR:6,XOR:16,MUX:6});
const part=(id,type,name,pins=[])=>({id,type,name,pins});
const fail=msg=>{throw Error(msg);};
export function buildHierarchyWave({modules,values},{stimulus=null,probes=[],load=20,pulse='step'}={}){
 if(!Array.isArray(values)||values.length!==6||!values.every(x=>Number.isInteger(x)&&x>=0&&x<=15)||
  !Number.isFinite(load)||load<1||load>200||!['step','pulse'].includes(pulse)||
  !Array.isArray(probes)||probes.length>cap.probes||new Set(probes).size!==probes.length)
  fail('階層波形的輸入、輸出負載、切換或探針設定不合法。');
 const compiled=compileModules(modules,'tree'),nl=compiled.netlist();
 const expect='abcdef'.split('').flatMap(c=>Array.from({length:4},(_,j)=>c+j));
 if(nl.inputs.length!==expect.length||nl.inputs.some(([k],j)=>k!==expect[j])||
    nl.outputs.length!==8||nl.outputs.some(([k],j)=>k!=='s'+j))
  fail('波形目前只接原六列四位元樹的對外埠。');
 const mos=nl.gates.reduce((a,n)=>a+(cost[n.op]??Infinity),0);
 if(nl.gates.length>cap.gates||nl.inputs.length>cap.inputs||nl.outputs.length>cap.outputBits||mos>cap.mos)
  fail('此階層超過教學 CMOS 專用模擬預算。');
 if(stimulus!==null&&!expect.includes(stimulus))fail('切換端須為根輸入位元。');
 const used=new Map(), sorted=[],ins=[],outs=[],bits={}, tags=new Map(),probeLookup=probeAliases(nl);
 let next=0;
 const model={bits,load,pulse,stimulus:null,probes:[]};
 const fixed=(tag,bit)=>{
  const n=part('n'+(++next),'INPUT',tag);
  sorted.push(n);bits[n.id]=bit;return n;
 };
 for(const [j,[k,signal]] of nl.inputs.entries()){
  const bit=(values[Math.floor(j/4)]>>(j%4))&1,n=fixed(k.toUpperCase(),bit);
  used.set(signal,n.id);ins.push(n);tags.set(n.id,'input:'+k);
  if(stimulus===k)model.stimulus=n.id;
 }
 for(const n of nl.gates){
  const id='n'+(++next);used.set(n.id,id);
  if(n.op==='ZERO'){
   sorted.push(part(id,'INPUT','0'));bits[id]=0;
  }else{
   sorted.push(part(id,n.op,n.id,n.pins.map(p=>used.get(p))));
  }
 }
 for(const [k,signal] of nl.outputs){
  const n=part('n'+(++next),'OUTPUT','T'+k.slice(1),[used.get(signal)]);
  sorted.push(n);outs.push(n);tags.set(n.id,'output:'+k);
 }
 for(const p of probes){
  const id=used.get(probeLookup.get(p));
  if(!id)fail('探針須選擇可辨認的內部閘或模組輸出。');
  if(model.probes.includes(id))fail('兩個探針接到同一實體網路，請留其中一個。');
  model.probes.push(id);tags.set(id,'probe:'+p);
 }
 if(sorted.some(n=>n.pins.some(id=>!id)))fail('階層線路尚未接完。');
 const result=emitCmos(model,{sorted,ins,outs});
 // Stable scope tags are metadata only, never used as SPICE identifiers.
 result.signals=result.signals.map(s=>({...s,id:tags.get(s.id)}));
 const before=Object.fromEntries(expect.map((k,j)=>[k,(values[j>>2]>>(j%4))&1]));
 const after=stimulus===null?before:{...before,[stimulus]:1-before[stimulus]};
 const logicalNets=new Map([...used].map(([path,spice])=>[path,'z'+spice]));
 for(const [alias,net] of probeLookup)logicalNets.set(alias,'z'+used.get(net));
 for(const [port,net] of nl.outputs)logicalNets.set('tree.'+port,'z'+used.get(net));
 return {...result,logicalNets:[...logicalNets],measure:{...compiled.measure,mos},probeChoices:[...probeLookup.keys()],
  before:compiled.evaluate(before).outputs,after:compiled.evaluate(after).outputs};
}
export function readHierarchyWave(result,plan){return waveData(result,plan.signals);}
