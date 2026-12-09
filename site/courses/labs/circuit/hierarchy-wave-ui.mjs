import {waveConditions,mismatch,pinBaseline,sampleTimes} from './hierarchy-ab.mjs?v=u7-ab-1';
import {hierarchySpiceFile} from './hierarchy-export.mjs?v=u7-spice-export-1';
import {buildHierarchyWave,readHierarchyWave} from './hierarchy-wave.mjs?v=u7-spice-export-1';
import {runDeck} from '../cmos/spice-session.mjs';
import {plot,waveCsv} from './view.mjs?v=u7-ab-1';
import {mountWaveMeasure,sampleNear} from './wave-measure.mjs';

const digital=o=>Array.from({length:8},(_,i)=>o['s'+i]<<i).reduce((a,b)=>a+b,0);
export function summarizeRun(plan,data){
 const ix=sampleTimes.map(t=>sampleNear(data.x,t));
 const results=ix.map(i=>Array.from({length:8},(_,j)=>data.rows.find(r=>r.id==='output:s'+j)?.values[i]));
 return {digital:[digital(plan.before),digital(plan.after)],analog:results.map(volts=>
  volts.every(Number.isFinite)?volts.reduce((sum,v,i)=>sum+((v>=.9?1:0)<<i),0):null)};
}

export function mountHierarchyWave(host,{editor,run=runDeck,draw=plot,mountMeasure=mountWaveMeasure}){
 const doc=host.ownerDocument, win=doc.defaultView;
 const el=(tag,text='')=>{const n=doc.createElement(tag);n.textContent=text;return n;};
 const head=el('h3','CMOS 波形｜目前階層電路');
 const bar=el('div');bar.className='hier-wave-params';
 const controls=el('details');const heading=el('summary','波形設定');
 const add=(caption,choices,def)=>{
  const label=el('label',caption),field=el('select');field.setAttribute('aria-label',caption);
  for(const [value,text] of choices){const option=el('option',text);option.value=value;field.append(option);}
  field.value=def;label.append(field);bar.append(label);return field;
 };
 const stimulus=add('切換輸入',[['','保持所有輸入'],...'ABCDEF'.split('').flatMap(c=>
  Array.from({length:4},(_,i)=>[c.toLowerCase()+i,c+i]))],'d2');
 const probe=add('內部探針',[['','不顯示'],...['left','right','third','fourth'].flatMap((id,j)=>
  ['s','k'].flatMap(k=>Array.from({length:[4,4,5,6][j]},(_,i)=>['tree/'+id+'.'+k+i,'CSA '+(j+1)+' '+k.toUpperCase()+i])))],'tree/right.s2');
 const choices=Array.from({length:8},(_,i)=>['s'+i,'T'+i]);
 const out1=add('第一個輸出',choices,'s2'),out2=add('第二個輸出',choices,'s5');
 controls.append(heading,bar,el('p','切換在 3 ns；各輸出負載 20 fF。圖上最多一個輸入、兩個輸出與一個探針。'));
 const runBtn=el('button','執行目前電路');runBtn.type='button';runBtn.className='hier-wave-run';
 const status=el('p');status.setAttribute('role','status');
 const numeric=el('p');numeric.className='hier-wave-summary';numeric.setAttribute('aria-live','polite');
 const result=el('div');result.className='hier-wave-result';
 const scope=el('details');scope.append(el('summary','模型與限制'),el('p',
  '兩值閘級讀數和 CMOS 電壓分開顯示。此處為教學 MOS（1.8 V）模型，不是晶片量測，也不支援階層版圖或 ATPG。階層波形最多 144 個展開元件、1,400 顆教學 MOS。'));
 const ab=el('div');ab.className='hier-wave-ab';
 const pin=el('button','設為 A 基準');pin.type='button';pin.disabled=true;
 const clear=el('button','清除基準');clear.type='button';clear.hidden=true;
 const comparison=el('p');comparison.className='hier-wave-compare';comparison.setAttribute('aria-live','polite');comparison.hidden=true;
 ab.append(pin,clear,comparison);
 host.append(head,runBtn,status,numeric,ab,result,controls,scope);
 const measureState={};
 let revision=0,latest=null,running=false,baseline=null;
 function updateCompare(){
  pin.disabled=!latest||latest.runId===baseline?.pinnedRevision;
  clear.hidden=!baseline;
  comparison.hidden=!baseline;
  if(!baseline)return {matched:false,prior:null};
  const info=summarizeRun(baseline.plan,baseline.data);
  const a='A 基準（CMOS 取樣）：'+info.analog.map(x=>x??'無資料').join(' → ')+'。';
  if(!latest){
   comparison.textContent=a+' 目前接線尚無可比的 B 結果。';
   return {matched:false,prior:null};
  }
  if(latest.runId===baseline.pinnedRevision){
   comparison.textContent=a+' 改接線後，以相同設定再跑一次，才會出現 B。';
   return {matched:false,prior:null};
  }
  const dif=mismatch(baseline,latest);
  if(dif.length){
   comparison.textContent=a+' 未疊圖：'+dif.join('、')+'不同。';
   return {matched:false,prior:null};
  }
  const b=summarizeRun(latest.plan,latest.data).analog;
  comparison.textContent=a+' B 本次：'+b.map(x=>x??'無資料').join(' → ')+'。紫色虛線＝A，實線＝B。';
  return {matched:true,prior:baseline.data};
 }
 pin.onclick=()=>{if(latest){baseline=pinBaseline(latest,latest.runId);paint();}};
 clear.onclick=()=>{baseline=null;if(latest)paint();else updateCompare();};
 function invalidate(message='目前接線未模擬。'){
  revision++;latest=null;
  status.textContent=message;numeric.textContent='';result.replaceChildren();runBtn.disabled=running;updateCompare();
 }
 function download(name,contents,type){
  const url=win.URL.createObjectURL(new win.Blob([contents],{type}));
  const a=el('a');a.href=url;a.download=name;host.append(a);a.click();a.remove();
  win.setTimeout(()=>win.URL.revokeObjectURL(url),1000);
 }
 function paint(){
  if(!latest)return;
  const {plan,data,when}=latest,summary=summarizeRun(plan,data);
  const pass=new Set([when.stimulus&&'input:'+when.stimulus,when.probe&&'probe:'+when.probe,'output:'+out1.value,'output:'+out2.value]);
  const chart={...data,rows:data.rows.filter(row=>pass.has(row.id)).map(row=>row.id.startsWith('probe:')?
   {...row,name:row.id.split('.').at(-1).toUpperCase()+' (探針)'}:row)};
  numeric.textContent='數位預期：'+summary.digital.join(' → ')+'。CMOS 取樣（2、5 ns；以 0.9 V 判位）：'+
   summary.analog.map(x=>x??'無法讀取').join(' → ')+'。';
  const graphic=el('div');graphic.className='scroll plot hier-wave-plot';
  graphic.tabIndex=0;graphic.setAttribute('aria-label','可橫向捲動的 CMOS 波形');
  const {prior}=updateCompare();
  graphic.innerHTML=draw(chart,when.probe?'probe:'+when.probe:null,{baseline:prior});
  const files=el('button','下載本次曲線 CSV');files.type='button';files.onclick=()=>{if(latest?.plan===plan)download('U7-六列壓縮樹-波形.csv',waveCsv(chart),'text/csv');};
  const now=el('p',`本次：${when.stimulus?when.stimulus.toUpperCase()+' 在 3 ns 切換':'保持輸入'} · 20 fF／輸出 · ${plan.measure.gates} 個展開元件／${plan.measure.mos} MOS`);
  const deck=el('button','下載本次 SPICE 網表');deck.type='button';
  deck.onclick=()=>{
   if(latest?.plan!==plan)return;
   try{download('U7-六列壓縮樹-本次模擬.cir',hierarchySpiceFile(plan),'text/plain');}
   catch(e){status.textContent=e.message;}
  };
  const exports=el('div');exports.className='hier-wave-downloads';exports.append(files,deck);
  result.replaceChildren(now,graphic,exports);
  mountMeasure(result,chart,measureState);
 }
 runBtn.onclick=async()=>{
  if(running)return;
  const id=++revision;
  running=true;runBtn.disabled=true;latest=null;numeric.textContent='';result.replaceChildren();updateCompare();
  status.textContent='正在模擬目前接線，約數秒。';
  try{
   const snapshot=editor.simulationSnapshot(),when={stimulus:stimulus.value,probe:probe.value};
   const conditions=waveConditions({...when,values:snapshot.values});
   const plan=buildHierarchyWave(snapshot,{...conditions,probes:when.probe?[when.probe]:[]});
   const data=readHierarchyWave(await run(plan.deck),plan);
   if(id!==revision)return;
   latest={plan,data,when,conditions,runId:id};status.textContent='模擬完成。';paint();
  }catch(e){if(id===revision){status.textContent=e.message||'波形模擬失敗。';latest=null;}}
  finally{running=false;runBtn.disabled=false;}
 };
 stimulus.onchange=probe.onchange=()=>invalidate('波形設定已變更，請重跑目前接線。');
 out1.onchange=out2.onchange=paint;
 invalidate();
 function selectNet(selection){
  if(selection.stimulus){
   stimulus.value=selection.stimulus;
   invalidate('已選取切換訊號，請執行目前電路。');
  }else if(selection.probe){
   if(![...probe.children].some(o=>o.value===selection.probe)){
    const additional=el('option',selection.probe);
    additional.value=selection.probe;
    probe.append(additional);
   }
   probe.value=selection.probe;
   invalidate('已選取探針，請執行目前電路。');
  }else if(selection.output){
   out1.value=selection.output;
   if(latest)paint();else status.textContent='已選取輸出，請執行目前電路。';
  }
  controls.open=true;
 }
 return {invalidate,selectNet};
}
