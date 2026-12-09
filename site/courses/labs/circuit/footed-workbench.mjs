import {compileMos,inspectNet,readMos,atMos} from './mos-transient.mjs';
import {footedGraph} from './footed-fixture.mjs';
import {showMosSvg,seriesForLegacy,csvForMos} from './editable-mos-view.mjs';

const setOfSlots={left:['MPfoot','MNfoot','MFfoot','nf'],right:['MPopen','MNopen','MFopen','nr']};
const byId=(p,id)=>p.parts.find(x=>x.id===id);
const acceptedNets=new Set([...footedGraph().nets,'nr']);
const fixedBody={MPfoot:'vf',MPopen:'vu',MNfoot:'0',MNopen:'0',MFfoot:'0',MFopen:'0'};
const fixedExperimentNames=['Vf','Vu','Vc','Va','Cfoot','Copen'];
const probeNs=[1,2,3.4,6,7.8];
const readOne=p=>JSON.stringify(p);
export function validateCompareProject(p){
 compileMos(p);
 const stock=footedGraph(), deviceNames=Object.keys(fixedBody);
 if(!p.nets.every(n=>acceptedNets.has(n))||!stock.nets.filter(n=>n!=='nf').every(n=>p.nets.includes(n))||
     !p.parts.every(part=>fixedExperimentNames.includes(part.id)||deviceNames.includes(part.id))||
     p.title!==stock.title||readOne(p.probes)!==readOne(stock.probes)||readOne(p.tran)!==readOne(stock.tran)||
     !deviceNames.slice(0,4).every(id=>Boolean(byId(p,id))))throw Error('這個入口只重開 A5 動態閘比較的 JSON。');
 for(const id of fixedExperimentNames){
  const a=byId(stock,id),b=byId(p,id);
  if(!b||
     (a.kind==='cap'?(a.kind!==b.kind||a.p!==b.p||a.n!==b.n||b.ff<1||b.ff>200):readOne(a)!==readOne(b)))
   throw Error('PWL 測試條件與負載端點應維持 A5 範本設定。');
 }
 for(const d of p.parts.filter(q=>deviceNames.includes(q.id))){
  const model=d.id.startsWith('MP')?'PDEV':'NDEV';
  if(d.kind!=='mos'||d.b!==fixedBody[d.id]||d.model!==model||d.w!==(model==='PDEV'?.65:1.6)||d.l!==.18)
    throw Error('這個範本保留各電晶體的基體、模型與尺寸。');
 }
 if(byId(p,'Cfoot').ff!==byId(p,'Copen').ff)throw Error('兩側負載須相同。');
 return p;
}
export function currentFooter(p,side){return !!byId(p,setOfSlots[side][2]);}
export function footerEdit(p,side){
 const [,pullId,footId,tail]=setOfSlots[side]||[];
 if(!tail)throw Error('選擇左側或右側。');
 const q=structuredClone(validateCompareProject(p)), pull=byId(q,pullId), foot=byId(q,footId);
 if(foot){
  const pins=inspectNet(q,tail);
  if(foot.d!==tail||pull.s!==tail||foot.s!=='0'||pins.length!==2||q.probes.some(x=>x.net===tail))throw Error('這側已有其他接線改動。請先把下拉源極、底部開關汲極接回同一專用節點，並把底部開關源極接地。');
  pull.s=foot.s;
  q.parts=q.parts.filter(x=>x.id!==footId);
  q.nets=q.nets.filter(x=>x!==tail);
 }else{
  if(pull.s!=='0'||q.nets.includes(tail))throw Error('請先把這側的下拉源極接地，並確認沒有佔用底部開關的專用節點。');
  q.nets.push(tail);
  pull.s=tail;
  q.parts.splice(q.parts.indexOf(pull)+1,0,{id:footId,d:tail,g:'clk',s:'0',b:'0',kind:'mos',model:'NDEV',w:1.6,l:.18});
 }
 return validateCompareProject(q);
}
export function patchedCompare(p,id,pin,value){
 if(!['d','g','s'].includes(pin)||!p.nets.includes(value))throw Error('請選取合法的接腳與網路。');
 const q=structuredClone(p), part=byId(q,id);
 if(part?.kind!=='mos')throw Error('只修改電晶體接腳。');
 part[pin]=value;
 return validateCompareProject(q);
}
const title='自組電晶體：動態閘比較';
const style=`<style>
[data-mos-circuit] svg,[data-mos-wave] svg{width:100%;height:auto;display:block}
[data-mos-grid]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:.75rem}
[data-mos-grid]>figure{margin:0;min-width:0}
[data-mos-grid] figcaption{font-weight:650;margin:.15rem 0 .4rem}
[data-mos-panel] label{display:inline-flex;align-items:center;gap:.35rem}
[data-mos-panel] input[type=number]{width:4.75rem}
[data-mos-wave]{min-height:2.25rem}
[data-mos-pins]{margin-top:.6rem}
@media(max-width:780px){[data-mos-grid]{grid-template-columns:minmax(0,1fr)}}
</style>`;
export function mountFootedWorkbench(host,{runDeck,plot,download,doc=host.ownerDocument,params=new URLSearchParams()}){
 host.innerHTML=style+`<summary>${title}</summary><section class="card" data-mos-panel aria-labelledby="mos-local-title">
<h2 id="mos-local-title">加減底部開關，對照輸出與供電電流</h2>
<p>同一份電晶體接線用來畫圖、產生 SPICE 和模擬。本範本獨立於下方閘級畫布。<a href="../cmos/footed-unfooted/">原講義實驗</a></p>
<div class="bar">
<button type="button" data-action="left"></button><button type="button" data-action="right"></button>
<label>每側負載 (fF) <input data-load type="number" min="1" max="200" value="12" required></label>
<button type="button" data-action="run">模擬目前接線</button>
<button type="button" data-action="reset">還原講義接線</button>
</div>
<div class="bar"><label>在圖中標出 <select data-net></select></label><output data-pins></output></div>
<p role="status" data-status>請執行目前接線。</p>
<div data-mos-grid><figure><figcaption>目前電晶體接線</figcaption><div data-mos-circuit></div></figure>
<figure><figcaption>波形與供電電流（電源送出為正）</figcaption><div data-mos-wave>執行後會顯示波形。</div></figure></div>
<div class="scroll" data-samples hidden></div>
<div class="bar"><button type="button" data-action="schematic">下載電路圖</button>
<button type="button" data-action="save">下載可編輯 JSON</button>
<label>重開接線 JSON <input type="file" accept=".json,application/json" data-file></label>
<button type="button" data-action="deck" disabled>下載 SPICE</button>
<button type="button" data-action="wave" disabled>下載波形 SVG</button>
<button type="button" data-action="csv" disabled>下載 CSV</button></div>
<details data-mos-pins><summary>逐顆電晶體：調整 D／G／S</summary>
<div class="scroll"><table aria-label="目前電晶體端點"><thead><tr><th>元件</th><th>汲極 D</th><th>閘極 G</th><th>源極 S</th><th>基體 B</th></tr></thead><tbody></tbody></table></div></details>
</section>`;
 const el=s=>host.querySelector(s);
 const action=k=>el('[data-action="'+k+'"]');
 const netPick=el('[data-net]'), load=el('[data-load]'), status=el('[data-status]'), tbody=el('tbody');
 let project=footedGraph(), revision=0, result=null, busy=false, imported=0;
 const option=(value,label=value)=>{const o=doc.createElement('option');o.value=value;o.textContent=label;return o;};
 function showDiagram(){
  const node=netPick.value, pins=node?inspectNet(project,node):[];
  el('[data-mos-circuit]').innerHTML=showMosSvg(project,node);
  el('[data-pins]').textContent=node?pins.map(({id,pin})=>id+' '+pin.toUpperCase()).join(' · ')||'這條網路未接端點。':'';
 }
 function render(){
  for(const [key,side] of [['left','左'],['right','右']])action(key).textContent=(currentFooter(project,key)?'移除':'新增')+side+'側底部開關';
  const old=netPick.value;
  netPick.replaceChildren(option('','不標示'),...project.nets.map(n=>option(n,n==='0'?'GND':n)));
  netPick.value=project.nets.includes(old)?old:'';
  load.value=String(byId(project,'Cfoot').ff);
  tbody.replaceChildren();
  for(const p of project.parts.filter(x=>x.kind==='mos')){
   const row=tbody.insertRow(), head=doc.createElement('th');
   head.scope='row';head.textContent=p.id;row.append(head);
   for(const pin of ['d','g','s']){
    const select=doc.createElement('select');
    select.setAttribute('aria-label',p.id+' '+pin.toUpperCase());select.replaceChildren(...project.nets.map(n=>option(n)));
    select.value=p[pin];
    select.onchange=()=>change(()=>patchedCompare(project,p.id,pin,select.value));
    row.insertCell().append(select);
   }
   row.insertCell().textContent=p.b;
  }
  showDiagram();
 }
 function invalidate(message){
  revision++;result=null;status.textContent=message;
  el('[data-mos-wave]').textContent='執行後會顯示波形。';
  el('[data-samples]').replaceChildren();el('[data-samples]').hidden=true;
  for(const key of ['deck','wave','csv'])action(key).disabled=true;
 }
 function change(fn,message='接線已更新，請重新模擬。'){
  imported++;
  try {const next=validateCompareProject(fn());invalidate(message);project=next;render();}
  catch(e){status.textContent=e.message;}
 }
 netPick.onchange=showDiagram;
 for(const side of ['left','right'])action(side).onclick=()=>change(()=>footerEdit(project,side));
 action('reset').onclick=()=>change(footedGraph,'已還原講義接線，請重新模擬。');
 load.oninput=()=>{imported++;invalidate("負載已調整，請重新模擬。");};
 load.onchange=()=>{if(!load.checkValidity()){status.textContent='負載須為 1–200 fF，請修正再模擬。';invalidate(status.textContent);return;}
  const value=load.valueAsNumber;
  change(()=>{const next=structuredClone(project);for(const id of ['Cfoot','Copen'])byId(next,id).ff=value;return next;});
 };
 action('run').onclick=async()=>{
  if(busy||!load.checkValidity()){if(!busy)load.reportValidity();return;}
  if(byId(project,'Cfoot').ff!==load.valueAsNumber)load.onchange();
  invalidate('正在跑 ngspice…');
  const token=revision,current=project;
  busy=true;action('run').disabled=true;
  try{
   const deck=compileMos(current), data=readMos(current,await runDeck(deck));
   if(revision!==token)return;
   const wave=plot(seriesForLegacy(data,probeNs)).replace(/aria-label="[^"]*"/,'aria-label="目前接線的輸入、輸出與供電電流波形"')
    .replaceAll('Y有','Y左').replaceAll('Y無','Y右').replaceAll('I有','I左').replaceAll('I無','I右');
   result={deck,data,wave};
   el('[data-mos-wave]').innerHTML=wave;
   el('[data-samples]').innerHTML='<table><caption>取樣讀值：同一實驗的五個時刻</caption><thead><tr><th>時間</th><th>左輸出 (V)</th><th>右輸出 (V)</th><th>左供電 (µA)</th><th>右供電 (µA)</th></tr></thead><tbody>'+probeNs.map(ns=>{
    const r=atMos(data,ns);
    return `<tr><th scope="row">${ns} ns</th>`+['v(yf)','v(yu)','i(vf)','i(vu)'].map(k=>`<td>${r[k].toFixed(3)}</td>`).join('')+'</tr>';
   }).join('')+'</tbody></table>';
   el('[data-samples]').hidden=false;
   for(const key of ['deck','wave','csv'])action(key).disabled=false;
   const r=atMos(data,2);
   status.textContent='2 ns：左／右供電 '+r['i(vf)'].toFixed(2)+'／'+r['i(vu)'].toFixed(2)+' µA。';
  }catch(e){if(token===revision)status.textContent='模擬未完成：'+e.message;}
  finally{busy=false;action('run').disabled=false;}
 };
 action('save').onclick=()=>download('mos-footed-project.json',JSON.stringify(project,null,2)+'\n','application/json');
 action('schematic').onclick=()=>download('mos-footed-circuit.svg',showMosSvg(project,netPick.value),'image/svg+xml');
 action('deck').onclick=()=>{if(result)download('mos-footed.cir',result.deck,'text/plain');};
 action('csv').onclick=()=>{if(result)download('mos-footed.csv',csvForMos(result.data),'text/csv');};
 action('wave').onclick=()=>{if(result)download('mos-footed.svg',result.wave,'image/svg+xml');};
 el('[data-file]').onchange=async e=>{
  const input=e.currentTarget,f=input.files?.[0];input.value='';
  if(!f)return;
  if(f.size>32768){status.textContent='檔案太大，請選擇這個範本匯出的接線 JSON。';return;}
  const token=++imported;
  try{
   const json=JSON.parse(await f.text());
   if(token===imported)change(()=>json,'已重開接線，請重新模擬。');
  }catch{if(token===imported)status.textContent='無法讀取接線 JSON；目前接線未改動。';}
 };
 render();
 if(params.get('example')==='footed')host.open=true;
 return {project:()=>structuredClone(project)};
}
