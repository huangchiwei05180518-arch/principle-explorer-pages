export function network(mode='base'){
 const g=new Map([['S',[['A',3],['B',7],['T',8]]],['A',[['T',2]]],['B',[['A',-6]]],['T',[]]]);
 if(mode==='reachable')g.get('A').push(['B',5]);
 if(mode==='island'){g.set('X',[['Y',-3]]);g.set('Y',[['X',1]]);}
 return g;
}
export function rounds(g,source){
 if(!g.has(source))throw Error('unknown source');
 const d0=new Map([...g.keys()].map(v=>[v,v===source?0:Infinity]));
 const frames=[{d:d0,via:new Map,changed:[]}];
 for(let k=1;k<=g.size;k++){
  const old=frames.at(-1).d, d=new Map(old),via=new Map;
  for(const [u,edges] of g){const du=old.get(u);if(!Number.isFinite(du))continue;
   for(const [v,w] of edges){const offer=du+w;if(offer<d.get(v)){d.set(v,offer);via.set(v,u);}}
  }
  const changed=[...g.keys()].filter(v=>d.get(v)<old.get(v));frames.push({d,via,changed});
 }
 return frames;
}
export function bounded(frames,k,target){
 if(!Number.isFinite(frames[k].d.get(target)))return null;
 const rev=[target];let v=target;
 for(let j=k;j>0;j--){const via=frames[j].via;if(via.has(v)){v=via.get(v);rev.push(v);}}
 return rev.reverse();
}
export function classify(g,frames){
 const last=g.size,seed=frames[last].changed,affected=new Set(seed),queue=[...seed];
 for(let i=0;i<queue.length;i++){for(const [v] of g.get(queue[i]))if(!affected.has(v)){affected.add(v);queue.push(v);}}
 return new Map([...g.keys()].map(v=>[v,affected.has(v)?-Infinity:frames[last-1].d.get(v)]));
}
