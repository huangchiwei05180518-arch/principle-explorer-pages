import {figureVariant} from './fig950-layout-map.mjs';
import {allLayers,layoutSvg,markerFor,netNames} from './fig950-render.mjs';
const options=['a','b','s','sb','yb','n1','n1p','n1n','n2','n2p','n2n','vdd','0'];
const label={diffusion:'擴散',gate:'閘極',metal:'金屬',contacts:'接點'};
export function mountFig950(host,{params=new URLSearchParams(),download}={}){
 host.innerHTML=`<summary>反相多工器的版圖比較（圖 9.50）</summary>
 <section class="card" aria-labelledby="layout950-title">
 <h2 id="layout950-title">中間節點短接後，版圖多了什麼？</h2>
 <p>兩個原圖接法同時看。黑方塊是接點。切換顯示圖層不會改接線；沒有提供製程尺寸、剖面或送製規則。</p>
 <div class="bar"><label>標示網路 <select data-950="net"><option value="">不標示</option>${options.map(i=>`<option value="${i}">${netNames[i]}</option>`).join('')}</select></label>
 ${Object.entries(label).map(([k,n])=>`<label><input type="checkbox" value="${k}" checked data-950-layer> ${n}</label>`).join('')}
 <button type="button" data-950="reset">重設檢視</button></div>
 <style>
 [data-950-grid]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem;max-width:66rem}
 [data-950-grid] figure{margin:0;min-width:0}
 [data-950-grid] svg{height:auto;width:100%;max-height:51vh;min-height:230px;display:block}
 [data-950-grid] figcaption{min-height:2.4em}
 @media(max-width:720px){[data-950-grid]{grid-template-columns:minmax(0,1fr)}[data-950-grid] svg{max-height:none}}
 </style>
 <div data-950-grid>${['a','b'].map(k=>`<figure><div data-950="figure-${k}"></div><figcaption data-950="note-${k}" aria-live="polite"></figcaption><button type="button" data-950="save-${k}">下載 (${k}) 目前的 SVG</button></figure>`).join('')}</div>
 </section>`;
 const el=k=>host.querySelector('[data-950="'+k+'"]'), pick=el('net'), toggles=[...host.querySelectorAll('[data-950-layer]')];
 let current={};
 const draw=()=>{
  const net=options.includes(pick.value)?pick.value:'';
  const layers=Object.fromEntries(toggles.map(x=>[x.value,x.checked]));
  for(const k of ['a','b']){
   current[k]=layoutSvg(k,{net,layers});
   el('figure-'+k).innerHTML=current[k];
   el('note-'+k).textContent=net?markerFor(figureVariant(k),net):(k==='a'?'N1、N2 各短接上下擴散區。':'中間的輸出 Ȳ 是唯一跨兩列的訊號金屬線。');
  }
 };
 el('reset').onclick=()=>{pick.value='';toggles.forEach(x=>{x.checked=true;});draw();};
 pick.onchange=draw;toggles.forEach(s=>{s.onchange=draw;});
 for(const k of ['a','b'])el('save-'+k).onclick=()=>download?.('fig950-'+k+'.svg',current[k],'image/svg+xml');
 const net=params.get('net950');if(options.includes(net))pick.value=net;
 const hidden=(params.get('hide950')??'').split(',');toggles.forEach(x=>{if(Object.hasOwn(allLayers,x.value)&&hidden.includes(x.value))x.checked=false;});
 draw();
 if(params.get('example')==='mux-layout950')host.open=true;
}
