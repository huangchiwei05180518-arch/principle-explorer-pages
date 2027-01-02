// 從接線找出單級靜態 CMOS 閘：上拉和下拉各是一棵串並聯樹。找不到就回傳原因，不硬畫。
const isMos=part=>part.kind==='pmos'||part.kind==='nmos';
// 把 from 到 to 之間的電晶體化簡成串並聯樹；樹的葉子是元件，series 由 from 排到 to。
export function seriesParallel(devices,from,to){
 let edges=devices.map(part=>({a:part.d,b:part.s,tree:{part}}));
 const turn=tree=>tree.series?{series:[...tree.series].reverse().map(turn)}:tree.parallel?{parallel:tree.parallel.map(turn)}:tree;
 const flat=(kind,...trees)=>({[kind]:trees.flatMap(tree=>tree[kind]??[tree])});
 for(let changed=true;changed;){
  changed=false;
  for(let i=0;i<edges.length&&!changed;i++)for(let j=i+1;j<edges.length;j++){
   const p=edges[i],q=edges[j];
   if(p.a===q.a&&p.b===q.b||p.a===q.b&&p.b===q.a){
    edges[i]={a:p.a,b:p.b,tree:flat('parallel',p.tree,p.a===q.a?q.tree:turn(q.tree))};
    edges.splice(j,1);changed=true;break;
   }
  }
  if(changed)continue;
  const nets=new Set(edges.flatMap(edge=>[edge.a,edge.b]));
  for(const net of nets){
   if(net===from||net===to)continue;
   const touching=edges.filter(edge=>edge.a===net||edge.b===net);
   if(touching.length!==2||touching.some(edge=>edge.a===edge.b))continue;
   const [p,q]=touching, left=p.b===net?p:{a:p.b,b:p.a,tree:turn(p.tree)}, right=q.a===net?q:{a:q.b,b:q.a,tree:turn(q.tree)};
   edges=edges.filter(edge=>!touching.includes(edge));
   edges.push({a:left.a,b:right.b,tree:flat('series',left.tree,right.tree)});
   changed=true;break;
  }
 }
 if(edges.length!==1)return null;
 const [edge]=edges;
 return edge.a===from&&edge.b===to?edge.tree:edge.a===to&&edge.b===from?turn(edge.tree):null;
}
// 回傳 {stages:[{out,high,pull:{p,n},devices}], loose:[不屬於任何一級的元件], reasons}
export function analyse(circuit){
 const rails=new Set(['0',...circuit.supply]), driven=new Set(circuit.stimuli.map(item=>item.p));
 const mos=circuit.parts.filter(isMos), groups=[], left=new Set(mos);
 for(const first of mos){
  if(!left.delete(first))continue;
  const group=[first], nets=new Set([first.d,first.s].filter(net=>!rails.has(net)));
  for(let grew=true;grew;){
   grew=false;
   for(const part of left)if(nets.has(part.d)||nets.has(part.s)){
    left.delete(part);group.push(part);grew=true;
    for(const net of [part.d,part.s])if(!rails.has(net))nets.add(net);
   }
  }
  groups.push({devices:group,nets});
 }
 const stages=[],loose=[],reasons=[];
 const sort=({devices,nets})=>{
  const names=devices.map(part=>part.id).join('、');
  const fail=why=>{loose.push(...devices);reasons.push(`${names}：${why}`);};
  const p=devices.filter(part=>part.kind==='pmos'), n=devices.filter(part=>part.kind==='nmos');
  // 傳輸閘接在某一級的輸出上時，兩邊會連成一組。先把傳輸閘拿開，剩下的若分得出完整的級，就分開處理。
  const gates=devices.filter(part=>![part.d,part.s].some(net=>rails.has(net))&&devices.some(other=>other.kind!==part.kind&&(other.d===part.d&&other.s===part.s||other.d===part.s&&other.s===part.d)));
  if(gates.length&&gates.length<devices.length){
   const rest=analyse({...circuit,parts:devices.filter(part=>!gates.includes(part))});
   if(rest.stages.length){
    stages.push(...rest.stages);loose.push(...rest.loose,...gates);reasons.push(...rest.reasons,`${gates.map(part=>part.id).join('、')}：是傳輸閘，不是上拉和下拉組成的閘。`);
    return;
   }
  }
  const high=p.flatMap(part=>[part.d,part.s]).find(net=>circuit.supply.includes(net));
  const outs=[...nets].filter(net=>p.some(part=>part.d===net||part.s===net)&&n.some(part=>part.d===net||part.s===net));
  if(!high||outs.length!==1){fail('不是一組上拉接 VDD、下拉接地、中間共用一個輸出的閘。');return;}
  if(driven.has(outs[0])){fail('輸出同時接了訊號源。');return;}
  if(p.some(part=>part.b!==high)||n.some(part=>part.b!=='0')){fail('基板沒有接到 VDD 或地。');return;}
  const pull={p:seriesParallel(p,high,outs[0]),n:seriesParallel(n,outs[0],'0')};
  if(!pull.p||!pull.n){fail('上拉或下拉不是單純的串並聯。');return;}
  stages.push({out:outs[0],high,pull,devices});
 };
 groups.forEach(sort);
 stages.sort((a,b)=>mos.indexOf(a.devices[0])-mos.indexOf(b.devices[0]));
 return {stages,loose,reasons};
}
// 版圖的閘極排列：同一條多晶矽跨過一顆 PMOS 和一顆 NMOS，找擴散區斷口最少的順序。
export const PAIR_LIMIT=8;
export function gateOrder(stage){
 const p=stage.devices.filter(part=>part.kind==='pmos'), n=stage.devices.filter(part=>part.kind==='nmos');
 if(p.length>PAIR_LIMIT)return {reason:`一級最多排 ${PAIR_LIMIT} 對電晶體。`};
 const count=list=>JSON.stringify(list.map(part=>part.g).sort());
 if(count(p)!==count(n))return {reason:'PMOS 和 NMOS 的閘極沒有成對，這版還不會排。'};
 // 每列記住「左端在上一個位置的右端」的最小斷口數，兩種擺向各一。
 const step=(row,part)=>[[part.s,part.d],[part.d,part.s]].map(([a,b])=>{
  let best={cost:Infinity};
  for(const from of row){const cost=from.cost+(from.end===null||from.end===a?0:1);if(cost<best.cost)best={cost,end:b,path:[...from.path,{part,left:a,right:b}]};}
  return best;
 });
 const start=[{cost:0,end:null,path:[]}], low=row=>Math.min(...row.map(item=>item.cost)), pick=row=>row.find(item=>item.cost===low(row)).path;
 let best=null;
 (function walk(pr,nr,pl,nl){
  const cost=low(pr)+low(nr);
  if(best&&cost>=best.cost)return;
  if(!pl.length){best={cost,p:pick(pr),n:pick(nr)};return;}
  for(const a of pl)for(const b of nl)if(a.g===b.g)walk(step(pr,a),step(nr,b),pl.filter(x=>x!==a),nl.filter(x=>x!==b));
 })(start,start,p,n);
 return {breaks:best.cost,p:best.p,n:best.n};
}
