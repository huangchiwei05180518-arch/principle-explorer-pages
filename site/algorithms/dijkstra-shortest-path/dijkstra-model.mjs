export function network(fee=0){
  return new Map([['S',[['A',9],['B',2],['T',12]]],['A',[['C',fee],['T',6]]],['B',[['A',3],['C',4]]],['C',[['T',2]]],['T',[]],['X',[]]]);
}
export function run(graph,source,watch=null){
  if(!graph.has(source))throw Error('unknown source');
  for(const edges of graph.values())for(const [v,w] of edges)if(!graph.has(v)||!Number.isFinite(w)||w<0)throw Error('graph requires known nodes and finite nonnegative weights');
  const d=new Map([...graph.keys()].map(v=>[v,Infinity])),pred=new Map([...graph.keys()].map(v=>[v,null])),fixed=new Set;
  d.set(source,0);if(watch)watch(null,[],d,pred,fixed);
  while(true){
    let u=null,best=Infinity;for(const v of graph.keys())if(!fixed.has(v)&&d.get(v)<best){u=v;best=d.get(v);}
    if(u===null)break;fixed.add(u);const tried=watch?[]:null;
    for(const [v,w] of graph.get(u)){const old=d.get(v),offer=best+w;
      if(offer<old){d.set(v,offer);pred.set(v,u);}
      if(tried)tried.push({v,w,old,offer,updated:offer<old});
    }
    if(watch)watch(u,tried,d,pred,fixed);
  }return {d,pred,fixed};
}
export function snapshots(graph,source){
 const states=[];run(graph,source,(u,tried,d,pred,fixed)=>states.push({u,tried,d:new Map(d),pred:new Map(pred),fixed:new Set(fixed)}));return states;
}
export function route(state,source,t){
 if(!Number.isFinite(state.d.get(t)))return null;
 const reverse=[t];while(reverse.at(-1)!==source)reverse.push(state.pred.get(reverse.at(-1)));
 return reverse.reverse();
}
