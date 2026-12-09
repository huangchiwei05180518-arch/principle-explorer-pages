import {ops,ready} from './graph-model.mjs';
import {render} from './visual.mjs';
const el=id=>document.getElementById(id);
const b=id=>{const a=document.createElement('button');a.type='button';a.textContent='#'+id+' '+ops.find(x=>x.id===id).op;return a};
let mode='data', done=[], url;
function graph(){
 if(url)URL.revokeObjectURL(url);
 url=URL.createObjectURL(new Blob([render(mode)],{type:'image/svg+xml'}));
 const im=document.createElement('img'),a=document.createElement('a');
 im.src=url;im.width=722;im.height=502;
 im.alt=mode==='data'?'原有十一個運算和八條資料相依。保留每個運算的輸入與對外輸出。':'同一組運算與八條相依實線；虛線連到 NOP 0 和 NOP n。';
 a.href=url;a.download=mode==='data'?'data-flow.svg':'sequencing.svg';a.textContent='匯出'+(mode==='data'?'資料流圖':'排序相依圖')+' SVG';
 el('graphic').replaceChildren(im,a);
 for(const k of ['data','sequence'])el(k).setAttribute('aria-pressed',String(k===mode));
}
function drawControls(){
 const available=ready(done);
 el('info').textContent=available.length?'可做：'+available.map(x=>'#'+x).join('、'):'11 個運算都排進順序了。';
 el('order').textContent=done.length?'這次順序：'+done.map(x=>'#'+x).join(' → '):'還沒排入運算。';
 el('reset').disabled=!done.length;
 const nodes=available.map(id=>{
  const e=b(id);
  e.addEventListener('click',()=>{if(!ready(done).includes(id))return;done.push(id);drawControls();const next=el('ops').querySelector('button');(next??el('reset')).focus()});
  return e;
 });
 el('ops').replaceChildren(...nodes);
}
for(const k of ['data','sequence'])el(k).addEventListener('click',()=>{mode=k;graph()});
el('reset').addEventListener('click',()=>{done=[];drawControls();el('ops').querySelector('button')?.focus()});
graph();drawControls();
