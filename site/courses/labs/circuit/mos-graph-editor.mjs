import {compileMos,inspectNet,readMos,atMos} from './mos-transient.mjs';
import {showMosSvg,csvForMos} from './editable-mos-view.mjs';
import {splitGraph,keeperGraph} from './mux4cd-model.mjs';
import {footedGraph} from './footed-fixture.mjs';
import {footerEdit,currentFooter,validateCompareProject} from './footed-workbench.mjs';
import {currentChart} from './mos-current-view.mjs';
import {inverterGraph} from './mos-dc.mjs';
import {mountMosDC} from './mos-dc-panel.mjs';

const slots=['d','g','s'];
const boundaries=g=>g.traces.some(t=>t.name==='v(f)');
export function openMosGraph(input){
 const g=structuredClone(input);
 compileMos(g);
 const powered=new Set(g.parts.filter(p=>p.kind==='dc'&&p.n==='0'&&p.v>0).map(p=>p.p));
 if(g.parts.some(p=>p.kind==='mos'&&(p.model==='NDEV'?p.b!=='0':p.b!=='vdd'&&!powered.has(p.b))))
  throw Error('接腳檢視只接受 NMOS 基體接地、PMOS 基體接 vdd 或已接地的正直流電源。');
 return g;
}
export function editMosPin(project,id,pin,net){
 const g=structuredClone(project);
 const d=g.parts.find(x=>x.id===id&&x.kind==='mos');
 if(!d||!slots.includes(pin)||!g.nets.includes(net))throw Error('接腳或網路無效。');
 d[pin]=net;
 return openMosGraph(g);
}
const fixtures={mux4c:()=>splitGraph(),mux4d:()=>keeperGraph(true),footed:footedGraph,inverter:inverterGraph};
const cplNames=Object.freeze({cpl:'CPL：交叉 PMOS 上拉',cplbare:'CPL：無交叉上拉'});
export function openMosFixture(name){
 if(!Object.hasOwn(fixtures,name))throw Error('沒有這個 MOS 範本。');
 return openMosGraph(fixtures[name]());
}
export function mountMosGraph(host,{params=new URLSearchParams(),runDeck,download,doc=host.ownerDocument,cplProject,extraFixtures={}}){
 host.innerHTML=`<summary>電晶體接線：通用 MOS 網路</summary><section class="card" aria-labelledby="general-mos-heading">
 <h2 id="general-mos-heading">編輯電晶體網路</h2>
 <p>改汲極 D、閘極 G、源極 S，接腳圖、SPICE 網表和模擬會使用同一份接線。這是電晶體接腳圖，不是閘級畫布或佈局。</p>
 <div class="bar"><label>載入範本 <select data-mge="fixture"><option value="mux4c">四選一 (c)：分開中點</option><option value="mux4d">四選一 (d)：回授上拉</option><option value="inverter">CMOS 反相器</option><option value="footed">A5 動態閘：有／無底部開關</option></select></label>
 <button type="button" data-mge="load">載入範本</button><label>重開接線 JSON <input type="file" data-mge="file" accept=".json,application/json"></label>
 <button type="button" data-mge="run">模擬目前接線</button></div>
 <div class="bar"><label>追蹤網路 <select data-mge="net"></select></label><output data-mge="pins"></output></div>
 <div class="bar" data-mge="footops" hidden><button type="button" data-mge="leftfoot"></button><button type="button" data-mge="rightfoot"></button><a href="?example=footed">回原動態閘比較</a></div>
 <p data-mge="figback" hidden><a>回三種多工器比較</a></p>
 <p role="status" data-mge="status"></p>
 <style>[data-mosdc="plot"] svg{width:100%;height:auto}[data-mge="figure"] svg{width:100%;min-width:390px;height:auto;display:block}</style>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:.75rem">
 <div class="drawing" data-mge="figure" style="max-height:55vh;overflow:auto"></div>
 <div><div data-mge="current"></div><div class="scroll" data-mge="samples" hidden></div></div>
 </div>
 <div class="bar"><button type="button" data-mge="save">下載可編輯 JSON</button><button type="button" data-mge="svg">下載接腳 SVG</button>
 <button type="button" data-mge="deck" disabled>下載 SPICE</button><button type="button" data-mge="csv" disabled>下載 CSV</button></div>
 <details><summary>逐顆調整 D／G／S</summary><table aria-label="電晶體端點編輯"><thead><tr><th>元件</th><th>汲極 D</th><th>閘極 G</th><th>源極 S</th><th>基體 B</th></tr></thead><tbody></tbody></table></details>
 <details data-mge="dc"><summary>直流轉移曲線</summary>
 <p>掃描 0–1.8 V；其他電壓源固定在直流值或暫態第一點。這是穩態分析，不判定電荷保存或切換延遲。</p>
 <div class="bar"><label>掃描來源 <select data-mosdc="source"></select></label><label>輸出網路 <select data-mosdc="output"></select></label>
 <label>步距 <select data-mosdc="step"><option value="0.001">1 mV</option><option value="0.0005">0.5 mV</option></select></label>
 <button type="button" data-mosdc="run">執行 DC 掃描</button></div>
 <div role="status" data-mosdc="status"></div><div class="drawing" data-mosdc="plot" style="max-width:42rem"></div>
 <div class="bar" data-mosdc="files" hidden><button type="button" data-mosdc="svg">下載曲線 SVG</button>
 <button type="button" data-mosdc="csv">下載曲線 CSV</button><button type="button" data-mosdc="cir">下載 DC SPICE</button></div>
 </details></section>`;
 const el=k=>host.querySelector('[data-mge="'+k+'"]'), fixture=el('fixture'), net=el('net'), tbody=host.querySelector('tbody');
 const option=(d,label=d)=>{const o=doc.createElement('option');o.textContent=label;o.value=d;return o;};
 const preset=params.get('source');
 if(preset?.startsWith('fig847-')){
   const back=el('figback');back.hidden=false;
   const link=back.querySelector('a'), q=new URLSearchParams({example:'a5-fig847',view:preset.slice(7)});
   for(const k of ['a','b','s'])if(params.has(k))q.set(k,params.get(k));
   link.href='?'+q;
 }
 const available={...fixtures};
 for(const [key,entry] of Object.entries(extraFixtures)){available[key]=entry.project;fixture.append(option(key,entry.label));}
 if(cplProject){
  for(const [k,label] of Object.entries(cplNames)){
   available[k]=()=>cplProject({a:1,b:0,s:1,restore:k==='cpl'});
   fixture.append(option(k,label));
  }
 }
 const loadFixture=k=>{
  if(!Object.hasOwn(available,k))throw Error('沒有這個 MOS 範本。');
  return openMosGraph(available[k]());
 };
 let project=loadFixture('mux4c'), rev=0, fileReq=0, result=null, busy=false;
 const dc=mountMosDC(el('dc'),{project:()=>project,runDeck,download,option});
 function circuit(){
  el('figure').innerHTML=showMosSvg(project,net.value);
  el('pins').textContent=net.value?inspectNet(project,net.value).map(({id,pin})=>id+' '+pin.toUpperCase()).join(' · '):'';
 }
 function clear(message){
  rev++;result=null;el('status').textContent=message;
  el('current').replaceChildren();el('samples').replaceChildren();el('samples').hidden=true;
  for(const k of ['deck','csv'])el(k).disabled=true;
 }
 function render(edit=null){
  const old=net.value;
  net.replaceChildren(option('','不標示'),...project.nets.map(k=>option(k)));
  net.value=project.nets.includes(old)?old:'';
  tbody.replaceChildren();let focus=null;
  for(const p of project.parts.filter(x=>x.kind==='mos')){
   const tr=tbody.insertRow(), th=doc.createElement('th');th.scope='row';th.textContent=p.id;tr.append(th);
   for(const pin of slots){
    const select=doc.createElement('select');select.setAttribute('aria-label',p.id+' '+pin.toUpperCase());
    select.replaceChildren(...project.nets.map(k=>option(k)));select.value=p[pin];
    select.onchange=()=>{if(!change(()=>editMosPin(project,p.id,pin,select.value),'已改接腳，請重新模擬。',[p.id,pin]))select.value=p[pin];};
    tr.insertCell().append(select);if(edit?.[0]===p.id&&edit?.[1]===pin)focus=select;
   }
   tr.insertCell().textContent=p.b;
  }
  let footerReady=false;try{validateCompareProject(project);footerReady=true;}catch{}
  el('footops').hidden=!footerReady;
  el('footops').style.display=footerReady?'':'none';
  if(footerReady)for(const [side,txt] of [['left','左側'],['right','右側']])
   el(side+'foot').textContent=txt+(currentFooter(project,side)?'移除底部開關':'加上底部開關');
  circuit();focus?.focus?.({preventScroll:true});
 }
 function change(f,msg,focus){
  fileReq++;
  try{const updated=openMosGraph(f());clear(msg);project=updated;render(focus);dc.refresh(!focus);return true;}catch(e){el('status').textContent=e.message;return false;}
 }
 net.onchange=circuit;
 for(const side of ['left','right'])el(side+'foot').onclick=()=>change(()=>footerEdit(project,side),'已修改底部開關，請重新模擬。');
 el('load').onclick=()=>change(()=>loadFixture(fixture.value),'已載入範本，請執行目前接線。');
 el('file').onchange=async e=>{
  const input=e.currentTarget,f=input.files?.[0];input.value='';if(!f)return;
  if(f.size>65536){el('status').textContent='檔案太大，請選擇有效的接線 JSON。';return;}
  const token=++fileReq;
  try{
   const g=JSON.parse(await f.text());
   if(token===fileReq)change(()=>g,'已重開接線，請執行目前接線。');
  }catch{if(token===fileReq)el('status').textContent='無法讀取接線 JSON；原接線未改。';}
 };
 el('run').onclick=async()=>{
  if(busy)return;clear('正在跑 ngspice…');
  const token=rev,g=project;
  busy=true;el('run').disabled=true;
  try{
   const deck=compileMos(g), data=readMos(g,await runDeck(deck));
   if(token!==rev)return;
   result={deck,data};const stop=data.t.at(-1)*1e9;
   const dualCurrent=['i(vf)','i(vu)'].every(n=>data.traces.some(t=>t.name===n));
   const times=dualCurrent&&stop>=7.8?[1,2,3.4,6,7.8]:stop>=6?[.8,1.8,3,6]:[.2,.5,.8].map(r=>r*stop), table=doc.createElement('table');
   const head=table.createTHead().insertRow();
   for(const label of ['時間 ns',...data.traces.map(t=>t.name+' '+t.unit)]){
    const th=doc.createElement('th');th.scope='col';th.textContent=label;head.append(th);
   }
   const body=table.createTBody();
   for(const t of times){
    const sample=atMos(data,t),row=body.insertRow();
    row.insertCell().textContent=t.toFixed(2);
    for(const k of data.traces)row.insertCell().textContent=sample[k.name].toFixed(3);
   }
   el('samples').replaceChildren(table);el('samples').hidden=false;
   el('current').innerHTML=currentChart(data);
   el('status').textContent=boundaries(data)?'模擬完成；'+times.at(-1).toFixed(2)+' ns 的 F＝'+atMos(data,times.at(-1))['v(f)'].toFixed(3)+' V。':'模擬完成；可查看取樣或下載完整資料。';
   for(const k of ['deck','csv'])el(k).disabled=false;
  }catch(e){if(token===rev)el('status').textContent='模擬未完成：'+e.message;}
  finally{busy=false;el('run').disabled=false;}
 };
 el('save').onclick=()=>download('mos-graph.json',JSON.stringify(project,null,2)+'\n','application/json');
 el('svg').onclick=()=>download('mos-graph.svg',showMosSvg(project,net.value),'image/svg+xml');
 el('deck').onclick=()=>{if(result)download('mos-graph.cir',result.deck,'text/plain');};
 el('csv').onclick=()=>{if(result)download('mos-graph.csv',csvForMos(result.data),'text/csv');};
 const name=params.get('source');
 if(Object.hasOwn(cplNames,name)&&!cplProject)throw Error('CPL 範本未載入。');
 if(Object.hasOwn(available,name))project=loadFixture(name);
 fixture.value=Object.hasOwn(available,name)?name:'mux4c';
 render();dc.refresh(true);el('dc').open=name==='inverter'||params.get('analysis')==='dc';clear('請執行目前接線。');host.open=true;
 return {project:()=>structuredClone(project)};
}
