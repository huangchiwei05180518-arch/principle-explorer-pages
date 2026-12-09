import {network,phases,pathTo} from './bfs-model.mjs';
const id=x=>document.getElementById(x),order=id('bfs-order'),target=id('bfs-target'),prev=id('bfs-prev'),next=id('bfs-next');let all=[],idx=0;
const graph=id('bfs-live-graph');
const nodes=[...graph.querySelectorAll('[data-bfs-node]')];
const edges=[...graph.querySelectorAll('[data-bfs-edge]')];

function renderGraph(state,target,path){
  const routeEdges=new Set();
  if(path)for(let i=1;i<path.length;i++)routeEdges.add([path[i-1],path[i]].sort().join(''));
  for(const edge of edges)edge.toggleAttribute('data-route',routeEdges.has(edge.dataset.bfsEdge));
  for(const node of nodes){
    const key=node.dataset.bfsNode, dist=state.d.get(key);
    node.toggleAttribute('data-seen',dist!==null);
    node.toggleAttribute('data-current',key===state.u);
    node.toggleAttribute('data-target',key===target);
    node.querySelector('[data-bfs-distance]').textContent=dist??(state.done?'∞':'–');
  }
}

function render(){
  const s=all[idx],t=target.value,path=pathTo(s,'S',t),k=s.d.get(t);
  const route=path?path.join(' → ')+'（'+k+' 段）'+(k?'；前驅 '+s.pred.get(t)+'。':'；起點無須前驅。'):s.done?'隊伍已空，從 S 不可達。':'尚未發現，現在還不能判定不可達。';
  const change=s.u?'取出 '+s.u+'。'+(s.added.length?'新發現 '+s.added.join('、')+'，前驅記為 '+s.u+'。':'沒有新發現，不重複入隊。'):'起點 S 已標為 0 段並入隊。';
  id('bfs-state').textContent='第 '+idx+' / '+(all.length-1)+' 步。'+change;
  renderGraph(s,t,path);
  id('bfs-queue').textContent=s.queue.length?s.queue.join(' → '):'空';id('bfs-route').textContent=t+' · '+route;
  const layers=[];for(const [v,dist] of s.d){if(dist!==null)(layers[dist]??=[]).push(v);}
  id('bfs-layers').textContent=layers.map((vs,n)=>n+' 段：'+vs.join('、')).join('；')+'。';
  prev.setAttribute('aria-disabled',String(idx===0));next.setAttribute('aria-disabled',String(idx===all.length-1));
}
function restart(){all=phases(network(order.value),'S');idx=0;render();}
order.addEventListener('change',restart);target.addEventListener('change',render);
prev.addEventListener('click',()=>{if(idx>0){idx--;render();}});next.addEventListener('click',()=>{if(idx<all.length-1){idx++;render();}});
restart();id('bfs-lab').hidden=false;
