import {gateModel} from './project.mjs?v=u7-4bit-1';
import {simulator,knownDifference} from '../../../vlsi-test/circuit-editor/engine.mjs';
// A two-frame teaching model, not a propagation delay or repeated clock simulator.
export function twoFrameProject(project,{feed,capture,observe,enable,level0,level1,fault=null}){
 const model=gateModel(project),input=new Set(model.ins.map(n=>n.id));
 if(!input.has(feed)||!input.has(enable)||feed===enable)throw Error('請選不同的 Q 回接輸入與兩拍要切換的輸入。');
 if(!model.ref.has(capture)||!model.ref.has(observe))throw Error('D 擷取與觀測來源必須在目前電路內。');
 if(![0,1].includes(level0)||![0,1].includes(level1))throw Error('切換輸入只能設為 0 或 1。');
 if(fault&&(!model.ref.has(fault.site)||![0,1].includes(fault.bit)))throw Error('固定故障位置或位元無效。');
 const evaluate=simulator(model.nodes,fault?{id:model.ref.get(fault.site),value:fault.bit}:null);
 const run=kind=>{
  const get=(q,b)=>{
   const rows=model.ins.map(n=>n.id===feed?q:n.id===enable?b:project.bits[n.id]);
   return evaluate(rows)[kind];
  };
  const d=model.ref.get(capture),y=model.ref.get(observe),a=get('X',level0),next=a.get(d),b=get(next,level1);
  return [{q:'X',y:a.get(y),d:next},{q:next,y:b.get(y),d:b.get(d)}];
 };
 const good=run('good'),faulty=run('faulty');
 return good.map((g,i)=>({frame:i,b:i?level1:level0,good:g,faulty:faulty[i],observed:knownDifference(g.y,faulty[i].y)}));
}
