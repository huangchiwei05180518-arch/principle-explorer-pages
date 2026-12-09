import {network,snapshots,route} from './dijkstra-model.mjs';
const by=id=>document.getElementById(id),fee=by('fare-fee'),target=by('fare-target'),prev=by('fare-prev'),next=by('fare-next');let states=[],k=0;
const fmt=v=>Number.isFinite(v)?String(v):'∞';
function render(){
 const s=states[k],t=target.value,d=s.d.get(t),p=route(s,'S',t),finished=k===states.length-1;
 const front=[...s.d].filter(([v,n])=>!s.fixed.has(v)&&Number.isFinite(n)).sort((a,b)=>a[1]-b[1]);
 const active=s.u===null?'尚未定案，第一個可選的是 S。':'本步定案 '+s.u+'（'+s.d.get(s.u)+' 點）。';
 const verdict=s.fixed.has(t)?'已定案：最低 '+d+' 點。':p?'暫定 '+d+' 點；雖有路線，尚未定案。':finished?'沒有有限候選，從 S 不可達。':'尚無已知路線，現在不能判定不可達。';
 by('fare-status').textContent='第 '+k+' / '+(states.length-1)+' 步。'+active+' 觀察 '+t+'：'+verdict;
 by('fare-changes').textContent=s.u===null?'還沒檢查出邊。':s.tried.length?s.tried.map(({v,w,old,offer,updated})=>s.u+' → '+v+'：'+s.d.get(s.u)+' + '+w+' = '+offer+(updated?'，原 '+fmt(old)+'，更新。':offer===old?'，同價保留前驅。':'，不比原 '+fmt(old)+' 便宜。')).join(' '):'這站沒有出邊。';
 by('fare-front').textContent=front.length?front.map(([v,n])=>v+'：'+n+' 點').join('；'):'無。';
 by('fare-route').textContent=p?p.join(' → ')+'（'+d+' 點）'+(s.fixed.has(t)?'，已定案。':'，僅為暫定。'):verdict;
 prev.setAttribute('aria-disabled',String(k===0));next.setAttribute('aria-disabled',String(finished));
}
function reset(){states=snapshots(network(Number(fee.value)),'S');k=0;render();}
fee.addEventListener('change',reset);target.addEventListener('change',render);
prev.addEventListener('click',()=>{if(k>0){k--;render();}});next.addEventListener('click',()=>{if(k<states.length-1){k++;render();}});
reset();by('fare-lab').hidden=false;
