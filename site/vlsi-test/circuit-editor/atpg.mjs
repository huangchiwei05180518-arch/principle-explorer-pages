import {simulator} from './engine.mjs';

export function searchTest(nodes,fault) {
  if(!fault) throw Error('請先選一個 stuck-at 故障。');
  const inputs=nodes.filter(n=>n.kind==='INPUT');
  const outputs=nodes.filter(n=>n.kind==='OUTPUT');
  if(inputs.length>8) throw Error('ATPG 步進最多支援 8 個輸入。');
  const simulate=simulator(nodes,fault);
  const partial=inputs.map(()=> 'X');
  const frames=[];
  const record=(kind,detail,en,run)=>frames.push({kind,detail,en,run:run||simulate([...partial])});
  record('start','所有輸入都是 X，依輸入順序先試 0、再試 1。','Unassigned inputs');
  function visit(index,wasActivated) {
    const run=simulate([...partial]);
    if(run.activated&&!wasActivated) {
      record('activate','故障已激發。檢查正常與故障的差異能否傳到輸出。','Fault activated',run);
    }
    if(run.detected) {
      const full=simulate(partial.map(value=>value==='X'?0:value));
      if(!full.detected) throw Error('候選向量未通過故障模擬。');
      record('found','找到向量 '+full.vector.join('')+'，補齊 X 後已用故障模擬重驗。','Test vector verified',full);
      return true;
    }
    const equal=outputs.every(n=>run.good.get(n.id)!=='X'&&run.good.get(n.id)===run.faulty.get(n.id));
    if(run.faultSite===fault.value||equal||index===inputs.length) {
      const inactive=run.faultSite===fault.value;
      record('conflict',inactive?'故障點的正常值等於固定值，這組指派無法激發。':
        '所有輸出已確定相同，這組指派無法偵測。',inactive?'Fault not activated':'No observable difference',run);
      return false;
    }
    for(const bit of [0,1]) {
      partial[index]=bit;
      const label=inputs[index].label;
      record('decision','試 '+label+' = '+bit+'，其餘未指定的輸入仍為 X。','Decision: '+label+' = '+bit);
      if(visit(index+1,run.activated)) return true;
      partial[index]='X';
      record('backtrack','撤回 '+label+' = '+bit+'，回到尚未探索的選擇。','Backtrack: '+label+' = '+bit);
    }
    return false;
  }
  if(!visit(0,false)) record('exhausted','所有輸入分支已排除。此電路在目前故障模型下沒有可偵測向量。','No test vector');
  return frames;
}
