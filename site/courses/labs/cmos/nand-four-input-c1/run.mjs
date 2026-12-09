import {runDeck} from '../spice-session.mjs';
import {controlLine,decodeWave,renderTopology,renderWave,sampleWave,toCsv} from './visual.mjs';
const status=document.getElementById('status'),run=document.getElementById('run'), results=document.getElementById('results');
const full=document.getElementById('schematic');
const links=[];
const make=(n,t)=>{const e=document.createElement(n);if(t!==undefined)e.textContent=t;return e;};
const objectURL=(body,mime)=>{const u=URL.createObjectURL(new Blob([body],{type:mime}));links.push(u);return u;};
const a=(url,file,title)=>{const link=make('a',title);link.href=url;link.download=file;return link;};
const img=(url,alt,h)=>{const el=make('img');el.src=url;el.alt=alt;el.width=360;el.height=h;return el;};
const pv=v=>(Math.abs(v)<.0005?0:v).toFixed(3);
let generation=0;
run.addEventListener('click',async()=>{
 const gen=++generation;run.disabled=true;status.textContent='正在執行兩組模擬…';
 for(const u of links.splice(0))URL.revokeObjectURL(u);
 results.replaceChildren();full.replaceChildren();
 try{
  const response=await fetch('./pulse.cir');if(!response.ok)throw Error('案例網表無法載入');
  const deck=await response.text(), control=deck.replace(/^VD .*$/m,controlLine);
  if(deck===control)throw Error('找不到 D 的脈衝設定');
  const svg=objectURL(renderTopology(deck),'image/svg+xml');
  full.append(img(svg,'OUT 往下依序經過 D、C、B、A 到地。C1 接在 D 和 C 之間，C2 接在 C 和 B 之間，C3 接在 B 和 A 之間。',450),
    a(svg,'nand-four-input-topology.svg','匯出接線 SVG'));
  const cases=[];
  for(const pulse of [true,false]){
   const tag=pulse?'pulse':'control', cur=pulse?deck:control;
   const w=decodeWave(await runDeck(cur));
   const graphic=objectURL(renderWave(w,pulse),'image/svg+xml'), csv=objectURL(toCsv(w),'text/csv'), net=objectURL(cur,'text/plain');
   const h=sampleWave(w,3.8), f=sampleWave(w,5.4);
   const box=make('section');box.className='result';box.id=tag;
   const heading=make('h2',pulse?'D 有早期脈衝':'D 無早期脈衝');
   const detail=make('p','共同上升前約 3.8 ns：C1 '+pv(h.x1)+' V、OUT '+pv(h.out)+' V。時序結束約 5.4 ns：C1 '+pv(f.x1)+' V、OUT '+pv(f.out)+' V。');
   const downloads=make('div');downloads.className='downloads';
   downloads.append(a(graphic,'nand-four-'+tag+'.svg','波形 SVG'),a(csv,'nand-four-'+tag+'.csv','資料 CSV'),a(net,'nand-four-'+tag+'.cir','案例網表'));
   box.append(heading,img(graphic,pulse?'D 單獨短脈衝期間 V_C1 升高，在 D 降低後仍保持；四輸入共同上升後下降。':'沒有早期 D 脈衝，V_C1 在四輸入共同上升前維持在接近零。',435),detail,downloads);cases.push(box);
  }
  if(gen===generation){results.replaceChildren(...cases);status.textContent='兩組模擬完成。早期 D 脈衝期間，OUT 仍高；不同的是 C1 有沒有先儲存電荷。';}
 }catch(e){status.textContent='未完成：'+e.message;}finally{run.disabled=false;}
});
