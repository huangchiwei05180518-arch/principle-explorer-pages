import {runDeck} from '../cmos/spice-session.mjs';
import {compileMos,readMos,atMos} from './mos-transient.mjs';
import {splitGraph,keeperGraph,stateOf} from './mux4cd-model.mjs';
import {splitSvg,keeperSvg,keeperWave} from './mux4cd-svg.mjs';

export function mountMux4cd(host,{params=new URLSearchParams(), download, simulate=runDeck}={}){
 host.innerHTML=`<summary>四選一：分離中點與回授上拉（A5）</summary><section class="card"><h2>四選一：追蹤串接中點和 F 回授</h2>
 <p class="mobile-bench-scope">獨立課程實驗，使用自己的教材電路。<a href="/principle-explorer-pages/digital-integrated-circuits/transmission-gate-mux/#four-pole-split-keeper">回課文</a> · <a href="/principle-explorer-pages/courses/labs/circuit/">回一般工作台</a></p>
 <form class="bar" data-m4cd="form"><label>接法 <select data-m4cd="variant"><option value="split">(c) P/N 中點分開</option><option value="keeper">(d) NMOS 回授上拉對照</option></select></label>
 <span data-m4cd="selectors">${['a','b','p1','p2','p3','p4'].map(k=>`<label><input type="checkbox" data-m4cd="${k}"${['b','p3'].includes(k)?' checked':''}> ${k.toUpperCase()}＝1</label>`).join(' ')}</span>
 <button type="submit" data-m4cd="go">執行目前接法</button></form>
 <p data-m4cd="condition"></p><p role="status" data-m4cd="status"></p>
 <style>[data-m4cd-grid]{display:flex;gap:1rem;align-items:center;flex-wrap:wrap}[data-m4cd-grid]>div{flex:1 1 345px;min-width:0}[data-m4cd-grid] svg{display:block;width:100%;height:auto;max-height:55vh}</style>
 <div data-m4cd-grid><div data-m4cd="figure"></div><div data-m4cd="wave" hidden></div></div>
 <div class="bar"><button type="button" data-m4cd="svg">下載接線圖</button><button type="button" data-m4cd="deck" disabled>下載 SPICE</button>
 <button type="button" data-m4cd="plain" hidden disabled>下載無 keeper 的 SPICE</button><button type="button" data-m4cd="wave-file" disabled hidden>下載波形 SVG</button>
 <a data-m4cd="reopen">重開設定</a></div></section>`;
 const el=k=>host.querySelector('[data-m4cd="'+k+'"]');
 let token=0, running=false, current=null;
 const state=()=>stateOf({a:+el('a').checked,b:+el('b').checked,data:[1,2,3,4].map(i=>+el('p'+i).checked)});
 const label=()=>el('variant').value==='keeper';
 const fmt=x=>Math.max(0,x).toFixed(3);
 function setup(){
  token++;current=null;
  const fixed=label(),s=state();
  el('selectors').hidden=fixed;
  el('wave').hidden=true;el('wave').replaceChildren();
  for(const k of ['deck','plain','wave-file'])el(k).disabled=true;
  for(const k of ['plain','wave-file'])el(k).hidden=!fixed;
  el('condition').textContent=fixed?'固定測試：先讓 P4 上升；刻意留出沒有選中支路的時段；最後切到低電位的 P2。':'A、B＝'+s.a+','+s.b+'；選中 '+s.selected.toUpperCase()+'，P/N 各有自己的串聯中點。';
  el('figure').innerHTML=fixed?keeperSvg(true):splitSvg(s);
  el('status').textContent='尚未執行。';
  el('reopen').href='?'+new URLSearchParams({example:'mux4-cd',case:fixed?'keeper':'split',a:s.a,b:s.b,data:s.data.join('')}).toString();
 }
 for(const k of ['variant','a','b','p1','p2','p3','p4'])el(k).onchange=setup;
 el('form').onsubmit=async e=>{
  e.preventDefault();if(running)return;
  setup();const check=token,fixed=label();running=true;el('go').disabled=true;el('status').textContent='正在跑 ngspice…';
  const calc=async model=>{const deck=compileMos(model);return {deck,data:readMos(model,await simulate(deck))};};
  try{
   if(fixed){
    const a=await calc(keeperGraph(false)),b=await calc(keeperGraph(true));
    if(check!==token)return;
    const wave=keeperWave(a.data,b.data);
    el('wave').innerHTML=wave;el('wave').hidden=false;
    current={deck:b.deck,plain:a.deck,wave};
    el('status').textContent='3 ns 無資料支路導通：無 keeper 的 F＝'+fmt(atMos(a.data,3)['v(f)'])+' V；有 keeper＝'+fmt(atMos(b.data,3)['v(f)'])+' V。已切到低電位 P2 後，在 6 ns 取樣，兩者均接近 0 V。';
    for(const k of ['plain','wave-file'])el(k).disabled=false;
   }else{
    const a=await calc(splitGraph(state()));
    if(check!==token)return;
    current={deck:a.deck};
    el('status').textContent='0.8 ns：F＝'+fmt(atMos(a.data,.8)['v(f)'])+' V（教學模型）。';
   }
   el('deck').disabled=false;
  }catch(e){if(check===token)el('status').textContent='模擬未完成：'+e.message;}
  finally{running=false;el('go').disabled=false;}
 };
 el('svg').onclick=()=>download?.(label()?'mux4cd-keeper.svg':'mux4cd-split.svg',el('figure').innerHTML,'image/svg+xml');
 el('deck').onclick=()=>{if(current)download?.(label()?'mux4cd-keeper.cir':'mux4cd-split.cir',current.deck,'text/plain');};
 el('plain').onclick=()=>{if(current?.plain)download?.('mux4cd-plain.cir',current.plain,'text/plain');};
 el('wave-file').onclick=()=>{if(current?.wave)download?.('mux4cd-wave.svg',current.wave,'image/svg+xml');};
 if(params.get('case')==='keeper')el('variant').value='keeper';
 for(const k of ['a','b']){const v=params.get(k);if(v==='0'||v==='1')el(k).checked=v==='1';}
 const bits=params.get('data');if(/^[01]{4}$/.test(bits??''))for(let k=0;k<4;k++)el('p'+(k+1)).checked=bits[k]==='1';
 setup();
 if(params.get('example')==='mux4-cd')host.open=true;
}
