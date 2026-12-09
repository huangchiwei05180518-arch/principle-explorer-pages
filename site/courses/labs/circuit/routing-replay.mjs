// Follow the same order and deduplicate a shared segment within one net, never across different nets.
export function replayRouting(report) {
 const used=new Map(), {capacity,routes:all}=report;
 let wirelength=0,unrouted=0;
 const pathKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;
 const snapshot=(step)=>({...report,routes:all.slice(0,step),wirelength,unrouted,
  overflow:[...used].filter(([,n])=>n>capacity).map(([id,count])=>({id,count,excess:count-capacity}))});
 const frames=[snapshot(0)];
 for(const [i,net] of all.entries()){
  const own=new Set();
  for(const b of net.branches){
   if(!b.routed)unrouted++;
   for(let j=1;j<b.path.length;j++)own.add(pathKey(b.path[j-1],b.path[j]));
  }
  wirelength+=own.size;
  for(const id of own)used.set(id,(used.get(id)||0)+1);
  frames.push(snapshot(i+1));
 }
 return frames;
}
