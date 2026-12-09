import {runDeck} from '../cmos/spice-session.mjs';
import {compileMos,readMos,atMos} from './mos-transient.mjs';
import {deviceGraph,stateOf} from './mux4ab-model.mjs';
import {drawMux4ab} from './mux4ab-svg.mjs';

export function mountMux4ab(host,{params=new URLSearchParams(),download,simulate=runDeck}={}){
 host.innerHTML=`<summary>四選一：傳輸閘與 NMOS 接法（A5）</summary><section class="card">
 <h2>同一條支路，兩種開關</h2><p>固定互補控制 A／Ā、B／B̄。四個資料端各自可設 0 或 1。兩側負載都為 20 fF。</p>
 <form class="bar" data-m4="run">
 ${['a','b','p1','p2','p3','p4'].map(k=>`<label><input type="checkbox" data-m4="${k}"${['b','p3'].includes(k)?' checked':''}> ${k.toUpperCase()}＝1</label>`).join('')}
 <button type="submit" data-m4="simulate">模擬兩個接法</button>
 </form>
 <p data-m4="selection"></p><p role="status" data-m4="status"></p>
 <style>
 [data-m4-grid]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem;max-width:68rem}
 [data-m4-grid] figure{margin:0;min-width:0}
 [data-m4-grid] svg{height:auto;width:100%;max-height:50vh;display:block}
 @media(max-width:720px){[data-m4-grid]{grid-template-columns:minmax(0,1fr)}[data-m4-grid] svg{max-height:none}}
 </style>
 <div data-m4-grid>${['tg','nmos'].map(k=>`<figure><div data-m4="figure-${k}"></div>
 <button type="button" data-m4="svg-${k}">下載 ${k==='tg'?'傳輸閘':'NMOS'} 接線圖</button>
 <button type="button" data-m4="deck-${k}" disabled>下載 SPICE</button></figure>`).join('')}</div>
 <div class="bar"><button type="button" data-m4="json">下載目前兩種接法的 JSON</button><a data-m4="reopen" href="?example=mux4-ab">重開目前設定</a></div></section>`;
 const el=k=>host.querySelector('[data-m4="'+k+'"]');
 const variants=['tg','nmos'];
 let rev=0, active=false, diagrams={}, results={};
 const bits=()=>stateOf({a:+el('a').checked,b:+el('b').checked,data:[1,2,3,4].map(i=>+el('p'+i).checked)});
 const color=()=>{const s=bits(), q=new URLSearchParams({example:'mux4-ab',a:s.a,b:s.b,data:s.data.join('')});
  el('selection').textContent='A、B＝'+s.a+','+s.b+'；只有 '+s.selected.toUpperCase()+' 這列的兩段開關都打開。';
  el('reopen').href='?'+q.toString();
  for(const k of variants){diagrams[k]=drawMux4ab(k,s);el('figure-'+k).innerHTML=diagrams[k];}
 };
 function changed(){
  rev++;results={};
  for(const k of variants)el('deck-'+k).disabled=true;
  el('status').textContent='請執行目前接線。';color();
 }
 for(const k of ['a','b','p1','p2','p3','p4'])el(k).onchange=changed;
 for(const k of variants){
  el('svg-'+k).onclick=()=>download?.('mux4ab-'+k+'.svg',diagrams[k],'image/svg+xml');
  el('deck-'+k).onclick=()=>{if(results[k])download?.('mux4ab-'+k+'.cir',results[k].deck,'text/plain');};
 }
 el('json').onclick=()=>download?.('mux4ab-projects.json',JSON.stringify(Object.fromEntries(variants.map(k=>[k,deviceGraph(k,bits())])),null,2)+'\n','application/json');
 el('run').onsubmit=async event=>{
  event.preventDefault();if(active)return;
  changed();const token=rev,s=bits();
  active=true;el('simulate').disabled=true;el('status').textContent='正在跑 ngspice…';
  try{
   const r={};
   for(const k of variants){
    const g=deviceGraph(k,s),deck=compileMos(g), data=readMos(g,await simulate(deck));
    r[k]={deck,f:atMos(data,.8)['v(f)']};
   }
   if(rev!==token)return;
   results=r;
   el('status').textContent='0.8 ns 的 F：傳輸閘 '+Math.max(0,r.tg.f).toFixed(3)+' V；NMOS '+Math.max(0,r.nmos.f).toFixed(3)+' V（教學模型）。';
   for(const k of variants)el('deck-'+k).disabled=false;
  }catch(e){if(rev===token)el('status').textContent='模擬未完成：'+e.message;}
  finally{active=false;el('simulate').disabled=false;}
 };
 for(const k of ['a','b']){const value=params.get(k);if(value==='0'||value==='1')el(k).checked=value==='1';}
 const data=params.get('data');if(/^[01]{4}$/.test(data??''))for(let i=0;i<4;i++)el('p'+(i+1)).checked=data[i]==='1';
 changed();
 if(params.get('example')==='mux4-ab')host.open=true;
}
