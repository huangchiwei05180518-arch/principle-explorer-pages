import {network,rounds,bounded,classify} from './bellman-model.mjs';
const el=id=>document.getElementById(id),choose=el('bf-case'),prev=el('bf-prev'),next=el('bf-next'),fmt=n=>n===Infinity?'∞':n===-Infinity?'−∞':String(n);let k,g,frames,classification;
function paint(){
 const n=g.size,end=k===n,last=frames[k],route=bounded(frames,k,'T');
 let text='';
 if(!k)text='只許 0 段：從 S 還沒有走任何邊。';
 else if(!end)text='只讀第 '+(k-1)+' 輪，寫入第 '+k+' 輪。'+(last.changed.length?'本輪下降：'+last.changed.join('、')+'。':'本輪沒有下降。');
 else text='第 '+n+' 輪是額外檢查。'+(last.changed.length?'嚴格下降的站：'+last.changed.join('、')+'。下游也須標記。':'全表沒有嚴格下降，從 S 沒有可達負環。')+' 無段數限制：'+[...classification].map(([v,price])=>v+'＝'+fmt(price)).join('，')+'。';
 el('bf-status').textContent='步驟 '+k+' / '+n+'。'+text;
 el('bf-values').textContent=[...last.d].map(([v,d])=>v+'：'+fmt(d)).join('；')+'。';
 el('bf-verdict').textContent=end?(classification.get('T')===-Infinity?'到 T 沒有最低值（−∞）。本輪有限上限下的 '+fmt(last.d.get('T'))+' 點不是全程最低價。':classification.get('T')===Infinity?'從 S 無法到達 T（∞）。':'不限段數的最低成本為 '+fmt(classification.get('T'))+' 點；一條最佳路線是 '+bounded(frames,n-1,'T').join(' → ')+'。'):route?'至多 '+k+' 段：'+route.join(' → ')+'，'+fmt(last.d.get('T'))+' 點。':'至多 '+k+' 段尚走不到 T。';
 prev.setAttribute('aria-disabled',String(k===0));next.setAttribute('aria-disabled',String(end));
}
function reset(){g=network(choose.value);frames=rounds(g,'S');classification=classify(g,frames);k=0;paint();}
choose.addEventListener('change',reset);prev.addEventListener('click',()=>{if(k>0){k--;paint();}});next.addEventListener('click',()=>{if(k<g.size){k++;paint();}});
reset();el('bf-lab').hidden=false;
