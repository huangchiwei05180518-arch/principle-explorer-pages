export function network(first='AB'){
  return new Map([['S',first==='BA'?['B','A']:['A','B']],['A',['S','C','T']],['B',['S','C']],['C',['A','B','T']],['T',['A','C']],['X',[]]]);
}
// With no teaching observer: each list entry is inspected once at most; no shift or queue copies.
export function bfs(graph,source,observer=null){
  const d=new Map(),pred=new Map(),q=[source];let h=0;
  for(const v of graph.keys()){d.set(v,null);pred.set(v,null);}
  d.set(source,0);
  if(observer)observer(null,[],q,h,d,pred);
  while(h<q.length){const u=q[h++],added=observer?[]:null;
    for(const v of graph.get(u)){if(d.get(v)!==null)continue;
      d.set(v,d.get(u)+1);pred.set(v,u);q.push(v);if(added)added.push(v);
    }
    if(observer)observer(u,added,q,h,d,pred);
  }
  return {d,pred};
}
export function phases(graph,source){const states=[];
  bfs(graph,source,(u,added,q,h,d,pred)=>states.push({u,added,queue:q.slice(h),d:new Map(d),pred:new Map(pred),done:h===q.length}));return states;
}
export function pathTo(state,source,t){
  if(state.d.get(t)===null)return null;
  const reverse=[t];while(reverse.at(-1)!==source)reverse.push(state.pred.get(reverse.at(-1)));
  return reverse.reverse();
}
