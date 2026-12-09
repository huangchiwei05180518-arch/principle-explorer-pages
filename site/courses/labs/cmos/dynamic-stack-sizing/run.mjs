import {runDeck} from '../spice-session.mjs';
import {control,deck,metrics,toCsv,waveform} from './model.mjs';
import {renderTopology,renderWave} from './visual.mjs';
const by=id=>document.getElementById(id), mk=(tag,t)=>{const e=document.createElement(tag);if(t!==undefined)e.textContent=t;return e};
const links=[];
const file=(text,mime,name,label)=>{
 const href=URL.createObjectURL(new Blob([text],{type:mime}));links.push(href);
 const a=mk('a',label);a.href=href;a.download=name;return a;
};
const fig=(node,asset,alt)=>{
 const img=mk('img');img.src=asset.href;img.alt=alt;node.replaceChildren(img,asset);
};
const button=by('run'), grid=by('case-data'), status=by('status');
const k=['A','G',control], decks=k.map(deck);
const mark=(n)=>n===null?'未達門檻':n.toFixed(3)+' ns';
function schematic(){
 fig(by('circuit'),file(renderTopology(...decks),'image/svg+xml','dynamic-stack-topology.svg','匯出接線圖 SVG'),'CK 同時接到預充電 PMOS 與底部 MN0。X 接反相器，六個輸入分別控制 MN6 到 MN1。');
}
schematic();
button.addEventListener('click',async()=>{
 button.disabled=true;status.textContent='正在計算 A、G 與缺一路的波形…';
 for(const l of links.splice(0))URL.revokeObjectURL(l);
 by('wave').replaceChildren();grid.replaceChildren();schematic();
 try{
  const waves=[];for(const d of decks)waves.push(waveform(await runDeck(d)));
  fig(by('wave'),file(renderWave(waves),'image/svg+xml','dynamic-stack-wave.svg','匯出波形圖 SVG'),'時脈拉高後，A 與 G 的 X 下降，Y 上升；有一路維持低的對照組 Y 未達 0.90 V。');
  const t=mk('table');t.setAttribute('aria-label','波形計時結果');
  const header=mk('tr');['案例','CK→Y 延遲','Y 上升時間','模擬檔'].forEach(x=>{const th=mk('th',x);th.scope='col';header.append(th)});const h=mk('thead');h.append(header);t.append(h);
  const body=mk('tbody');
  waves.forEach((w,i)=>{
   const m=metrics(w),r=mk('tr'),name=mk('th',k[i]);name.scope='row';
   const d=mk('td'),prefix=['a','g','g-i3-low'][i];
   d.append(file(decks[i],'text/plain',prefix+'.cir','網表'),document.createTextNode(' · '),file(toCsv(w),'text/csv',prefix+'.csv','CSV'));
   r.append(name,mk('td',mark(m.delay)),mk('td',mark(m.rise)),d);body.append(r);
  });t.append(body);grid.replaceChildren(t);
  status.textContent='三組模擬完成。延遲從 CK 上升到 0.90 V 起算；Y 也升到 0.90 V 時停止計時。';
 }catch(e){status.textContent='模擬未完成：'+e.message;}finally{button.disabled=false}
});
