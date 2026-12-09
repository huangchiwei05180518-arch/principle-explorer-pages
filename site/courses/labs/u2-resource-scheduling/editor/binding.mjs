const groups = Object.freeze([
  ['M1',['MUL'],['v1','v3'],[1,2],'#1d5b4d'],
  ['M2',['MUL'],['v2'],[1],'#384a82'],
  ['M3',['MUL'],['v6','v7'],[1,2],'#7b3864'],
  ['M4',['MUL'],['v8'],[1],'#7d3e14'],
  ['A1',['ADD','SUB'],['v9','v4','v5'],[2,3,4],'#854020'],
  ['A2',['ADD','LT'],['v10','v11'],[1,2],'#125e80'],
].map(([id,operators,members,beats,ink])=>Object.freeze({id,operators:Object.freeze(operators),members:Object.freeze(members),beats:Object.freeze(beats),ink})));

const exact = {
  v1:['MUL',1,[]],v2:['MUL',1,[]],v3:['MUL',2,['v1','v2']],
  v4:['SUB',3,['v3']],v5:['SUB',4,['v4','v7']],v6:['MUL',1,[]],
  v7:['MUL',2,['v6']],v8:['MUL',1,[]],v9:['ADD',2,['v8']],
  v10:['ADD',1,[]],v11:['LT',2,['v10']],
};

// This is a certificate of the source's particular binding, not a solver.
export function lectureBinding(normalized,data){
  const rows=new Map(normalized.map(o=>[o.id,o]));
  const windows=new Map(data.windows.map(o=>[o.id,o]));
  if(normalized.length!==11||rows.size!==11||data.windows.length!==11||windows.size!==11||data.horizon!==4)
    throw Error('講義分組只適用於 L11 原圖；請載入 L11 雙圖範例。');
  const seen=new Set(), membership=new Map();
  for(const g of groups){
    const occupied=new Set();
    for(const [i,id] of g.members.entries()){
      const op=rows.get(id), [operator,beat,deps]=exact[id];
      if(seen.has(id)||!op||op.duration!==1||op.operator!==operator||!g.operators.includes(op.operator)||
        op.deps.length!==deps.length||!deps.every(d=>op.deps.includes(d))||
        windows.get(id)?.early!==beat||g.beats[i]!==beat||occupied.has(beat))
        throw Error('目前運算、相依或占用拍與講義不同；請載入 L11 雙圖範例。');
      occupied.add(beat);seen.add(id);membership.set(id,g);
    }
  }
  return {groups,membership};
}
