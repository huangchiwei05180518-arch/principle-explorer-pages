import {runDeck} from '../spice-session.mjs';
import {orderDeck,orderResult,bodyResult,renderBody,renderOrder,orderCsv,bodyCsv} from './model.mjs';
const run=document.getElementById('run'), status=document.getElementById('status'), results=document.getElementById('results');
const make=(tag,value)=>{const e=document.createElement(tag);if(value!==undefined)e.textContent=value;return e;};
const urls=[];
function download(text,body,type,file){
 const link=make('a',text);link.href=URL.createObjectURL(new Blob([body],{type}));
 urls.push(link.href);link.download=file;return link;
}
function asset(parent,svg,alt,csv,deck,file){
 const a=download('圖解 SVG',svg,'image/svg+xml',file+'.svg');
 const img=make('img');img.src=a.href;img.alt=alt;img.width=360;
 const links=make('div');links.className='downloads';
 links.append(a,download('資料 CSV',csv,'text/csv',file+'.csv'),download('模型網表',deck,'text/plain',file+'.cir'));
 parent.append(img,links);
}
const val=v=>(Math.abs(v)<.0005?0:v).toFixed(3);
run.addEventListener('click',async()=>{
 run.disabled=true;status.textContent='計算中…';
 for(const url of urls.splice(0))URL.revokeObjectURL(url);results.replaceChildren();
 try{
  const reqs=await Promise.all([fetch('../nand-four-input-c1/pulse.cir'),fetch('./body-probe.cir')]);
  if(reqs.some(r=>!r.ok))throw Error('模型載入失敗');
  const [base,probe]=await Promise.all(reqs.map(r=>r.text()));
  const summary=make('div');summary.id='comparison'; const group=make('div');group.className='grid';
  for (const gamma of [.45,0]){
   let times=[];
   for(const last of ['D','A']){
     const deck=orderDeck(base,last,gamma),r=orderResult(await runDeck(deck));times.push(r.fall);
     const sec=make('section');sec.className='result';sec.append(make('h2','晚到：'+last+'，γ = '+gamma),
      make('p','最後一腳前 X1／X2／X3 為 '+r.before.slice(1).map(val).join('／')+' V；OUT 下降交越 '+r.fall.toFixed(6)+' ns。'));
     asset(sec,renderOrder(r,last,gamma),'共同時間軸：OUT、X1、X2、X3；棕線標最後輸入。',orderCsv(r),deck,'nand-'+last+'-last-'+gamma);
     group.append(sec);
   }
   summary.append(make('p','γ = '+gamma+'：A 晚相對 D 晚，OUT 下降的 0.9 V 交越相差 '+((times[1]-times[0])*1000).toFixed(2)+' ps。'));
  }
  const r=bodyResult(await runDeck(probe)), body=make('section');
  body.className='result single';body.id='body';
  const point=r.x.findIndex(v=>Math.abs(v-.4)<1e-8);
  body.append(make('h2','單顆 NMOS：只改 VSB'),make('p','VGS、VDS 固定在 1.2 V。VSB 由 0 到 0.4 V，汲極電流由 '+r.y[0].toFixed(2)+' 到 '+r.y[point].toFixed(2)+' µA。'));
  asset(body,renderBody(r),'保持 VGS 和 VDS 不變時，汲極電流隨 VSB 增加而下降。',bodyCsv(r),probe,'nmos-body-probe');
  results.append(summary,group,body);status.textContent='完成四組堆疊暫態與一組單管掃描。兩個對照的結論要分開讀。';
 }catch(e){status.textContent='未完成：'+e.message;}finally{run.disabled=false;}
});
