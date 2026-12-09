export const cols=10, rows=6;
const fixed=[
  {id:'IN',x:0,y:3,fixed:true},{id:'OUT1',x:9,y:1,fixed:true},{id:'OUT2',x:9,y:4,fixed:true}
];
const initial=[{id:'A',x:2,y:2},{id:'B',x:2,y:2},{id:'C',x:3,y:4},{id:'D',x:7,y:3}];
export const nets=[['IN','A'],['A','D'],['B','OUT1'],['C','OUT2']];
export const key=(x,y)=>y*cols+x;
export const point=i=>({x:i%cols,y:Math.floor(i/cols)});
const idx=n=>key(n.x,n.y);
const edge=(a,b)=>a<b?a+'-'+b:b+'-'+a;
export const distance=(p,q)=>Math.abs(p.x-q.x)+Math.abs(p.y-q.y);
export function example() {
  return {cells:structuredClone([...fixed,...initial]),blocked:new Set([0,1,2,4,5].map(y=>key(5,y)))};
}
export function measure(cells,blocked) {
  const byId=new Map(cells.map(n=>[n.id,n]));
  let overlap=0, forbidden=0;
  for(const [i,cell] of cells.entries()) {
    if(blocked.has(idx(cell))) forbidden++;
    for(const prior of cells.slice(0,i)) if(idx(prior)===idx(cell)) overlap++;
  }
  return {hpwl:nets.reduce((s,[a,b])=>s+distance(byId.get(a),byId.get(b)),0),overlap,forbidden};
}
export function legalSteps(cells,blocked) {
  const current=structuredClone(cells);
  const occupied=new Set(current.filter(n=>n.fixed).map(idx));
  const steps=[];
  for(const cell of current.filter(n=>!n.fixed)) {
    const before={x:cell.x,y:cell.y};
    const available=Array.from({length:cols*rows},(_,i)=>i).filter(i=>!occupied.has(i)&&!blocked.has(i));
    available.sort((a,b)=>distance(before,point(a))-distance(before,point(b))||a-b);
    if(!available.length) return null;
    const chosen=available[0];
    Object.assign(cell,point(chosen)); occupied.add(chosen);
    steps.push({cells:structuredClone(current),id:cell.id,dist:distance(before,cell),old:before});
  }
  return steps;
}
function route(start,end,blocked,usage,capacity) {
  const count=cols*rows;
  const costs=Array(count).fill(Infinity), previous=Array(count).fill(-1);
  const pending=new Set(Array.from({length:count},(_,i)=>i));
  costs[start]=0;
  while(pending.size) {
    let best=-1;
    for(const i of pending) if(best<0||costs[i]<costs[best]) best=i;
    if(!Number.isFinite(costs[best])) break;
    pending.delete(best);
    if(best===end) {
      const result=[];
      for(let i=end;i!==-1;i=previous[i]) result.unshift(i);
      return result;
    }
    const {x,y}=point(best);
    for(const [nx,ny] of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]) {
      if(nx<0||nx>=cols||ny<0||ny>=rows) continue;
      const next=key(nx,ny);
      if(!pending.has(next)||blocked.has(next)) continue;
      const add=(usage.get(edge(best,next))||0)>=capacity ? 7 : 1;
      if(costs[best]+add<costs[next]) {
        costs[next]=costs[best]+add;
        previous[next]=best;
      }
    }
  }
  return [];
}
export function routeSteps(cells,blocked,capacity) {
  const terminals=new Map(cells.map(n=>[n.id,idx(n)]));
  const usage=new Map(), routes=[], unrouted=[];
  return nets.map(([a,b])=>{
    // Only the selected net may enter its own terminals.
    const start=terminals.get(a),end=terminals.get(b);
    const keepOut=new Set([...blocked,...[...terminals.values()].filter(i=>i!==start&&i!==end)]);
    const path=route(start,end,keepOut,usage,capacity);
    if(!path.length) unrouted.push(a+'–'+b);
    for(let j=1;j<path.length;j++) {
      const k=edge(path[j-1],path[j]);
      usage.set(k,(usage.get(k)||0)+1);
    }
    routes.push(path);
    const overflow=[...usage].filter(([,n])=>n>capacity);
    return {routes:[...routes],unrouted:[...unrouted],a,b,length:Math.max(0,path.length-1),routed:path.length>0,
      overflow,totalOverflow:overflow.reduce((sum,[,n])=>sum+n-capacity,0)};
  });
}
