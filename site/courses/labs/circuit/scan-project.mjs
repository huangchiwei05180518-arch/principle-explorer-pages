import {gateModel} from './project.mjs?v=u7-4bit-1';
import {simulator,knownDifference} from '../../../vlsi-test/circuit-editor/engine.mjs';
import {scanChainRun} from './scan-chain.mjs';

export function scanProject(project, cells, steps, fault=null){
  if(!Array.isArray(cells)||cells.length===0||cells.length>8)throw Error('請設定 1 至 8 個掃描暫存器。');
  if(!Array.isArray(steps)||steps.length===0||steps.length>32)throw Error('請輸入 1 至 32 個操作。');
  const model=gateModel(project), inputIds=new Set(model.ins.map(n=>n.id));
  const feeds=new Map();
  for(const [i,c] of cells.entries()){
    if(!model.ref.has(c.capture))throw Error('Q'+(i+1)+' 的擷取來源不在目前電路。');
    if(c.feed){
      if(!inputIds.has(c.feed)||feeds.has(c.feed))throw Error('Q 的回接必須選目前電路的輸入，每個輸入至多接一個 Q。');
      feeds.set(c.feed,i);
    }
  }
  let inject=null;
  if(fault){
    if(!model.ref.has(fault.site)||![0,1].includes(fault.bit))throw Error('故障位置或固定值無效。');
    inject={id:model.ref.get(fault.site),value:fault.bit};
  }
  const score=simulator(model.nodes,inject);
  const run=(kind)=>scanChainRun(cells.map(c=>c.initial),steps,before=>{
    const vector=model.ins.map(n=>feeds.has(n.id)?before[feeds.get(n.id)]:project.bits[n.id]);
    const { [kind]: snapshot }=score(vector);
    return cells.map(c=>snapshot.get(model.ref.get(c.capture)));
  });
  const good=run('good'), faulty=run('faulty');
  return good.map((frame,i)=>({good:frame,faulty:faulty[i],observed:knownDifference(frame.serialOut,faulty[i].serialOut)}));
}
