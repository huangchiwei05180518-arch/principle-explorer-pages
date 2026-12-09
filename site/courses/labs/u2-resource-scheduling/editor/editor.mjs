import {decodeControlProject,encodeControlProject,maxBytes} from './control-project.mjs?v=1';
import {controlLink,controlFocus} from './control-entry.mjs?v=control-legacy-1';
import {mountAdderCompare} from './adder-compare-ui.mjs?v=control-legacy-1';
import {sharedBinding,controlExample} from './binding-trace.mjs?v=binding-ledger-1';
import {mountControlLedger} from './binding-control-ui.mjs?v=control-replay-1';
import {calculate,normalizeProject,timeWindows} from '../scheduler.mjs?v=binding-ledger-1';
import {windowGraph} from './windows-view.mjs?v=l11-binding-1';
import {lectureBinding} from './binding.mjs?v=l11-binding-1';
import {scheduleHu} from './hu.mjs';
import {compareForce,forceLoadSvg} from './force.mjs';
import {checkDeadline,feasibilitySvg} from './feasibility.mjs';
export function mountScheduleEditor(root,{params=new URLSearchParams(location.search),shareBase=()=>new URL(location.pathname,location.origin),simple=false}={}){
const q=id=>root.querySelector('#'+id);
function disclosure(label){
 const details=document.createElement('details'),summary=document.createElement('summary');
 summary.textContent=label;details.append(summary);
 return details;
}
root.classList.toggle('u2-simple',simple);
if(simple){
 const tools=disclosure('其他排程工具');
 tools.className='u2-extra-tools';
 const modeRow=q('mode').closest('.row');
 modeRow.before(tools);tools.append(modeRow,q('example-windows'),q('hu-options'),q('force-options'));
 // Keep resource counts in the main workflow. A separate result disclosure holds the detailed control view.
 const d=disclosure('控制時序與資料路徑');
 d.className='u2-control-detail';d.hidden=true;
 const panel=q('binding-control-panel');panel.before(d);d.append(panel);
}

const addCompare=mountAdderCompare(q('adder-compare'),{download:down});
const label=i=>i===0?'名稱':i===1?'運算':i===2?'左輸入':i===3?'右輸入':'占用拍數';
let linkedControl=null, replaying=null;
const controlLedger=mountControlLedger(q('binding-control-table'),{download:down,onBeat(beat){if(result?.control)result.controlBeat=beat;}});
let serial=0,result,windowData=null,selectedWindow=null,huData=null,huOp=null,huBeat=1,linkedHu=null,forceData=null,linkedForce=null,forceLoad=false,ilpData=null,linkedIlp=null,ilpVars=false;
function makeRow(values=['','ADD','','','1']){
 if(q('ops').rows.length>=32)return;
 const r=q('ops').insertRow();const n=++serial;
 for(const [i,v] of values.entries()){
   const c=r.insertCell(),x=document.createElement(i===1?'select':'input');
   if(i===1)['加法','乘法','減法','小於'].forEach((name,k)=>x.add(new Option(name,['ADD','MUL','SUB','LT'][k])));
   else if(i===4){x.type='number';x.min='1';x.max='8';x.required=true;}
   else{x.maxLength=i===0?16:24;x.required=true;}
   x.value=v;x.setAttribute('aria-label',label(i)+' '+n);c.append(x);
 }
 const b=document.createElement('button');b.type='button';b.textContent='移除';b.setAttribute('aria-label','移除運算 '+n);b.onclick=()=>{r.remove();invalidate();};r.insertCell().append(b);
}
function invalidate(){
 if(simple)root.querySelector('.u2-control-detail').hidden=true;
 addCompare.clear();
 result=undefined;windowData=null;huData=null;forceData=null;ilpData=null;q('force-panel').hidden=true;q('ilp-panel').hidden=true;q('hu-panel').hidden=true;q('binding-control-panel').hidden=true;q('share-fallback').hidden=true;q('share-status').textContent='';q('windows').hidden=true;q('results').hidden=true;q('save').hidden=true;q('save-control-project').hidden=true;
 q('status').classList.remove('err');q('status').textContent='';
}
function set(rows){q('ops').replaceChildren();serial=0;rows.forEach(makeRow);invalidate();}
q('add').onclick=()=>{makeRow();invalidate();};
q('fresh').onclick=()=>set([undefined]);
q('example').onclick=()=>set(controlExample);
q('project').addEventListener('input',invalidate);
q('project').addEventListener('change',invalidate);
const name=x=>(x.kind==='ADD'?'加減／比較單元 ':'乘法器 ')+x.unit;
const signs={ADD:'＋',MUL:'×',SUB:'−',LT:'＜'};
const l11=[
 ['v1','MUL','2','3'],['v2','MUL','4','2'],['v3','MUL','v1','v2'],['v4','SUB','v3','5'],
 ['v5','SUB','v4','v7'],['v6','MUL','9','2'],['v7','MUL','v6','2'],['v8','MUL','6','2'],
 ['v9','ADD','v8','5'],['v10','ADD','4','3'],['v11','LT','v10','8']
].map(a=>[...a,'1']);
q('mode').onchange=()=>{const mode=q('mode').value;q('resource-options').hidden=mode!=='resources'&&mode!=='ilp'&&mode!=='control';q('hu-options').hidden=mode!=='hu';q('hu-units').disabled=mode!=='hu';q('force-options').hidden=mode!=='force'&&mode!=='ilp';q('force-deadline').disabled=q('force-options').hidden;q('deadline-hint').textContent=mode==='ilp'?'留空用四拍。':'留空用最短拍數。';for(const box of q('resource-options').querySelectorAll('input'))box.disabled=q('resource-options').hidden;invalidate();};
q('example-windows').onclick=()=>{set(l11);q('mode').value='windows';q('mode').onchange();q('status').textContent='載入 L11 的相依關係，各運算用 1 拍；補入的常數只供操作，不是講義的算例數值。';};
function drawWindows(focus){
 const {normalized,windowResult,binding}=windowData;
 const graph=(key)=>windowGraph(normalized,windowResult,key,selectedWindow);
 q('window-heading').textContent=binding?'講義資源分組':'最早／最晚排程';
 q('window-guide').textContent=binding?'相同代號＝共用一個單元。同一單元一拍只能做一個運算；箭頭仍是原本的相依關係。':'先只看前後依賴，不限制單元數；最晚是在不延後整份設計的前提下。圖上標的是開始拍。';
 q('window-charts').classList.toggle('binding-chart',!!binding);
 q('binding-legend').hidden=!binding;q('export-binding').hidden=!binding;
 for(const b of root.querySelectorAll('[data-window-export]'))b.hidden=!!binding;
 q('window-charts').innerHTML=binding?'<div>'+bindingGraphic(true)+'</div>':'<div>'+graph('early')+'</div><div>'+graph('late')+'</div>';
 if(binding)q('binding-legend').textContent='M1–M4：乘法器 · A1：加／減 · A2：加／比較 · NOP：不占單元';
 const item=windowResult.windows.find(o=>o.id===selectedWindow);
 q('window-horizon').textContent='不限制單元數時最少 '+windowResult.minimum+' 拍。';
 q('window-info').textContent=binding?item.id+'：第 '+item.early+' 拍用 '+binding.membership.get(item.id).id+'。同組：'+binding.membership.get(item.id).members.join('、')+'。':item.id+'：最早第 '+item.early+' 拍、最晚第 '+item.late+' 拍開始，可延後 '+item.slack+' 拍。前一步：'+(item.deps.join('、')||'無')+'；後一步：'+(item.next.join('、')||'無')+'。';
 if(focus!==undefined)q('window-charts').querySelectorAll('[data-window-op="'+item.id+'"]')[focus]?.focus({preventScroll:true});
}
function bindingGraphic(interactive){
 const {normalized,windowResult,binding}=windowData;
 return windowGraph(normalized,windowResult,'early',selectedWindow,{interactive,binding,title:'L11 p.8 · ASAP 資源分組'});
}
q('export-binding').onclick=()=>{if(windowData?.binding)down(bindingGraphic(false),'l11-p8-resource-binding.svg','image/svg+xml');};
function selectOp(target){
 const w=target.closest('[data-window-op]');if(!w||!windowData)return;
 const which=Array.from(q('window-charts').querySelectorAll('[data-window-op="'+w.dataset.windowOp+'"]')).indexOf(w);
 selectedWindow=w.dataset.windowOp;drawWindows(which);
}
q('window-charts').onclick=e=>selectOp(e.target);
q('window-charts').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();selectOp(e.target);}};
for(const b of root.querySelectorAll('[data-window-export]'))b.onclick=()=>{if(windowData)down(windowGraph(windowData.normalized,windowData.windowResult,b.dataset.windowExport,selectedWindow,{interactive:false}),b.dataset.windowExport==='early'?'asap.svg':'alap.svg','image/svg+xml');};

function huGraphic(interactive){
 const {certificate,normalized}=huData;
 const rows=timeWindows(normalized).windows.map(o=>({...o,early:certificate.beats[o.id]}));
 const current=certificate.cycles[huBeat-1];
 return windowGraph(normalized,{windows:rows,horizon:certificate.cycles.length},'early',huOp,{interactive,title:'Hu · 開始拍',priorities:certificate.priorities,cycle:current});
}
function drawHu(){
 const c=huData.certificate,stage=c.cycles[huBeat-1];
 q('hu-beat').textContent='第 '+huBeat+'／'+c.cycles.length+' 拍';
 q('hu-prev').disabled=huBeat===1;q('hu-next').disabled=huBeat===c.cycles.length;
 q('hu-scope').textContent=c.guaranteedTreeShape?'每筆一拍、同型單元，且每筆至多有一個直接後續；同標號按輸入順序。':'這份設計有分叉，這裡只用最長後續路徑作排序，不保證最少拍數。';
 const row=(label,ids)=>{const p=document.createElement('p');p.textContent=label+'：'+(ids.map(id=>id+'（標號 '+c.priorities[id]+'）').join('、')||'無');return p;};
 q('hu-result').replaceChildren(row('本拍就緒',stage.ready),row('本拍選取',stage.chosen),row('留待下一拍',stage.waiting));
 q('hu-graph').innerHTML=huGraphic(true);
 q('hu-node-note').textContent=huOp?huOp+' 的標號 '+c.priorities[huOp]+'，排在第 '+c.beats[huOp]+' 拍。':'點任一運算查看標號與開始拍。';
}
q('hu-prev').onclick=()=>{if(huData&&huBeat>1){huBeat--;drawHu();}};
q('hu-next').onclick=()=>{if(huData&&huBeat<huData.certificate.cycles.length){huBeat++;drawHu();}};
function huSelect(target){const choice=target.closest('[data-window-op]');if(!choice||!huData)return;huOp=choice.dataset.windowOp;drawHu();q('hu-graph').querySelector('[data-window-op="'+huOp+'"]')?.focus({preventScroll:true});}
q('hu-graph').onclick=e=>huSelect(e.target);
q('hu-graph').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();huSelect(e.target);}};
q('hu-export').onclick=()=>{if(huData)down(huGraphic(false),'hu-schedule.svg','image/svg+xml');};
const signedForce=n=>(Math.abs(n)<.0005?'0.00':(n<0?'−':'+')+Math.abs(n).toFixed(2));
function forceGraph(which,interactive=true){
 const {normalized,data}=forceData;
 if(which==='load')return forceLoadSvg(data);
 const width=key=>{
  const counts=new Map();for(const x of data[key].windows)counts.set(x.early,1+(counts.get(x.early)??0));
  const pitch=Math.max(96,Math.min(205,Math.max(...normalized.map(o=>o.id.length))*7+48));
  return Math.max(...counts.values())*pitch+48;
 };
 return windowGraph(normalized,data[which],'early',data.focus,
  {interactive,compareWidth:Math.max(width('before'),width('after')),readable:true,windowLabels:new Set([data.focus,...data.changes.map(x=>x.id)]),title:which==='before'?'固定前 · 最早開始拍':'固定後 · 最早開始拍'});
}
function drawForce(){
 const {data}=forceData,range=data.before.windows.find(x=>x.id===data.focus);
 q('force-op').replaceChildren(...data.before.windows.map(o=>new Option(o.id,o.id,o.id===data.focus,o.id===data.focus)));
 q('force-beat').replaceChildren(...Array.from({length:range.late-range.early+1},(_,i)=>{
  const n=i+range.early;return new Option('第 '+n+' 拍',String(n),n===data.beat,n===data.beat);
 }));
 q('force-charts').innerHTML='<div>'+forceGraph('before')+'</div><div>'+forceGraph('after')+'</div>';
 q('force-load').innerHTML=forceGraph('load');
 q('force-charts').hidden=forceLoad;q('force-load').hidden=!forceLoad;
 q('force-view').textContent=forceLoad?'回到前後雙圖':'看資源負載';
 q('force-view').setAttribute('aria-pressed',String(forceLoad));
 const fmt=w=>w[0]===w[1]?'第 '+w[0]+' 拍':'第 '+w[0]+'–'+w[1]+' 拍';
 q('force-summary').textContent='期限 '+data.before.horizon+' 拍｜固定 '+data.focus+' 在第 '+data.beat+' 拍｜自身 '+signedForce(data.self)+'，總 Force '+signedForce(data.total);
 const show=x=>x.id+'：'+fmt(x.before)+' → '+fmt(x.after);
 const own=data.changes.find(x=>x.id===data.focus);
 const others=data.changes.filter(x=>x.id!==data.focus);
 const selected=own?show(own):data.focus+' 原本就是第 '+data.beat+' 拍，時窗未變';
 const top=[selected,...others.slice(0,1).map(show)];
 if(others.length>1)top.push('另 '+(others.length-1)+' 筆變動見明細');
 q('force-window-delta').replaceChildren(...top.map((t,k)=>{
  const b=document.createElement(k?'span':'strong');b.textContent=t;return b;
 }));
 const changed=data.changes.map(x=>show(x)+'（'+signedForce(x.score)+'）');
 q('force-changes-list').replaceChildren(...(changed.length?changed:['時窗未變。']).map(t=>{const li=document.createElement('li');li.textContent=t;return li;}));
}
function chooseForce(id,beat,focus=null){
 if(!forceData)return;
 const {ops,normalized,data}=forceData;
 forceData.data=compareForce(normalized,data.before.horizon,id,beat);
 result={project:{ops,deadline:data.before.horizon},...forceData.data};
 q('share-fallback').hidden=true;q('share-status').textContent='';
 drawForce();
 if(focus!==null)q('force-charts').querySelectorAll('[data-window-op="'+forceData.data.focus+'"]')[focus]?.focus({preventScroll:true});
}
q('force-op').onchange=()=>chooseForce(q('force-op').value);
q('force-beat').onchange=()=>chooseForce(q('force-op').value,Number(q('force-beat').value));
q('force-view').onclick=()=>{if(forceData){forceLoad=!forceLoad;q('share-fallback').hidden=true;q('share-status').textContent='';drawForce();}};
function selectForce(target){
 const n=target.closest('[data-window-op]');if(!n||!forceData)return;
 const index=Array.from(q('force-charts').querySelectorAll('[data-window-op="'+n.dataset.windowOp+'"]')).indexOf(n);
 if(n.dataset.windowOp!==forceData.data.focus)chooseForce(n.dataset.windowOp,undefined,index);
}
q('force-charts').onclick=e=>selectForce(e.target);
q('force-charts').onkeydown=e=>{if(e.target.closest('[data-window-op]')&&['Enter',' '].includes(e.key)){e.preventDefault();selectForce(e.target);}};
for(const b of root.querySelectorAll('[data-force-export]'))b.onclick=()=>{
 if(forceData){const k=b.dataset.forceExport;down(forceGraph(k,false),'force-'+k+'.svg','image/svg+xml');}
};
function ilpChart(interactive){
 const d=ilpData.data;
 if(!d.assigned)return '';
 const windows=d.choices.map(x=>({...x,early:d.assigned[x.id]}));
 return windowGraph(ilpData.normalized,{windows,horizon:d.deadline},'early',ilpData.selected,{interactive,title:'一組可行排法',readable:true});
}
function dataTable(title,labels,rows){
 const t=document.createElement('table');t.createCaption().textContent=title;
 const h=t.createTHead().insertRow();
 for(const label of labels){const th=document.createElement('th');th.textContent=label;h.append(th);}
 const b=t.createTBody();
 for(const values of rows){const r=b.insertRow();for(const v of values)r.insertCell().textContent=v;}
 return t;
}
function drawIlp(){
 const {normalized,data,selected}=ilpData;
 const feasible=data.status==='feasible';
 q('ilp-op').replaceChildren(...normalized.map(o=>new Option(o.id,o.id,o.id===selected,o.id===selected)));
 q('ilp-status').dataset.result=data.status;
 q('ilp-status').textContent=data.deadline+' 拍內'+(feasible?'可完成':data.status==='infeasible'?'不可行':'尚未判定');
 q('ilp-reason').textContent=data.reason;
 q('ilp-chart').innerHTML=ilpChart(true);
 q('ilp-chart').hidden=ilpVars||!feasible;q('ilp-vars').hidden=!ilpVars;
 q('ilp-export-chart').hidden=!feasible;
 q('ilp-view').setAttribute('aria-pressed',String(ilpVars));
 q('ilp-view').textContent=ilpVars?'回到判定':'看變數與資源';
 const choice=data.choices.find(x=>x.id===selected);
 const starts=choice?Array.from({length:choice.late-choice.early+1},(_,i)=>choice.early+i):[];
 const p=document.createElement('p');p.textContent='每筆只能選一個開始拍。每拍的使用數不可超過可用單元；多拍運算會一直占用到完成。此處逐一檢查 0/1 開始變數，沒有呼叫外部 ILP 求解器。';
 q('ilp-vars').replaceChildren(p,
  dataTable(selected+' 的開始變數',['候選拍','本解取值'],starts.map(n=>['第 '+n+' 拍',data.assigned?Number(data.assigned[selected]===n):'—'])),
  dataTable('各拍使用數 / 上限',['拍次','加減／比較','乘法'],Array.from({length:data.deadline},(_,i)=>[i+1,(data.occupancy?.ADD[i]??'—')+' / '+data.capacities.ADD,(data.occupancy?.MUL[i]??'—')+' / '+data.capacities.MUL])));
}
function selectIlp(id){
 if(!ilpData||!ilpData.normalized.some(o=>o.id===id))return;
 ilpData.selected=id;q('share-fallback').hidden=true;q('share-status').textContent='';drawIlp();
}
q('ilp-op').onchange=()=>selectIlp(q('ilp-op').value);
q('ilp-view').onclick=()=>{if(ilpData){ilpVars=!ilpVars;q('share-fallback').hidden=true;q('share-status').textContent='';drawIlp();}};
function ilpNode(target){const b=target.closest('[data-window-op]');if(!b||!ilpData)return;selectIlp(b.dataset.windowOp);q('ilp-chart').querySelector('[data-window-op="'+ilpData.selected+'"]')?.focus({preventScroll:true});}
q('ilp-chart').onclick=e=>ilpNode(e.target);
q('ilp-chart').onkeydown=e=>{if(e.target.closest('[data-window-op]')&&['Enter',' '].includes(e.key)){e.preventDefault();ilpNode(e.target);}};
q('ilp-export-chart').onclick=()=>{if(ilpData?.data.assigned)down(ilpChart(false),'deadline-schedule.svg','image/svg+xml');};
q('ilp-export-vars').onclick=()=>{if(ilpData)down(feasibilitySvg(ilpData.data,ilpData.selected),'deadline-vars.svg','image/svg+xml');};
q('project').onsubmit=e=>{
 e.preventDefault();invalidate();
 try{
   const ops=[...q('ops').rows].map(r=>{
     const [id,kind,left,right,duration]=[...r.querySelectorAll('input,select')].map(x=>x.value.trim());
     return {id,kind,left,right,duration:Number(duration)};
   });
   if(['windows','binding'].includes(q('mode').value)){
     const normalized=normalizeProject(ops),windowResult=timeWindows(normalized);
     const binding=q('mode').value==='binding'?lectureBinding(normalized,windowResult):null;
     windowData={normalized,windowResult,binding};selectedWindow=normalized.some(o=>o.id===selectedWindow)?selectedWindow:normalized[0].id;
     result={project:{ops},...windowResult,...(binding?{lectureBinding:binding.groups}: {})};
     drawWindows();q('windows').hidden=false;q('save').hidden=false;q('status').textContent=binding?'已顯示講義 p.8 的六個單元。':'已算出最早與最晚開始拍，點圖上的運算可對照。';return;
   }
   if(q('mode').value==='hu'){
     const units=Number(q('hu-units').value),certificate=scheduleHu(ops,units),normalized=normalizeProject(ops);
     huData={normalized,certificate};
     huBeat=linkedHu&&Number.isInteger(linkedHu.beat)&&linkedHu.beat>=1&&linkedHu.beat<=certificate.cycles.length?linkedHu.beat:1;
     huOp=linkedHu&&normalized.some(o=>o.id===linkedHu.op)?linkedHu.op:null;
     result={project:{ops,units},...certificate};
     drawHu();q('hu-panel').hidden=false;q('save').hidden=false;q('status').textContent='已排出每拍的候選和取用順序。';return;
   }
   if(q('mode').value==='force'){
     const normalized=normalizeProject(ops),v=q('force-deadline').value;
     const data=compareForce(normalized,v===''?undefined:Number(v),linkedForce?.op,linkedForce?.beat);
     forceData={ops,normalized,data};forceLoad=linkedForce?.view==='load';
     result={project:{ops,deadline:data.before.horizon},...data};
     drawForce();q('force-panel').hidden=false;q('save').hidden=false;q('status').textContent='已算出固定前後的時窗；可切換運算、拍次或查看負載。';return;
   }
   const counts={ADD:Number(q('adders').value),MUL:Number(q('multipliers').value)};
   if(q('mode').value==='ilp'){
     const normalized=normalizeProject(ops),v=q('force-deadline').value;
     const data=checkDeadline(normalized,v===''?4:Number(v),counts);
     const selected=normalized.some(o=>o.id===linkedIlp?.op)?linkedIlp.op:normalized[0].id;
     ilpData={normalized,data,selected};ilpVars=linkedIlp?.view==='vars';result={project:{ops},...data};
     drawIlp();q('ilp-panel').hidden=false;q('save').hidden=false;
     q('status').textContent='已檢查目前輸入與期限。';return;
   }
   const data=replaying?.data??calculate(ops,counts);result={project:{ops,counts},...data};
   if(q('mode').value==='control'){
    result.control=replaying?.control??sharedBinding(data);
    q('binding-control-panel').hidden=false;q('save').hidden=false;q('save-control-project').hidden=false;
    const f=replaying?.project.focus??controlFocus(result.control,linkedControl);
    const view=replaying?f.view:linkedControl?.view;
    controlLedger.show(result.control,f.beat,{view,op:f.op});
    addCompare.show(ops,counts,{kind:linkedControl?.kind,op:f.op,expand:view==='schedule'});
    if(simple){showTimeline(data);root.querySelector('.u2-control-detail').hidden=false;}
    q('status').textContent=simple?'已重新計算排程。':'已用目前運算的實際配置產生 SEL 和寫回控制。';
    return;
   }
   showTimeline(data);
   q('results').hidden=false;q('save').hidden=false;
   q('status').textContent='已完成排程。每拍的運算單元、輸入和寫回結果在下方。';
 }catch(err){q('status').classList.add('err');q('status').textContent=err.message;}
};
function showTimeline(data){
   q('summary').textContent='總共 '+data.steps.length+' 拍';
   q('steps').replaceChildren();
   for(const s of data.steps){
     const r=q('steps').insertRow();
     r.insertCell().textContent='第 '+s.beat+' 拍';
     r.insertCell().textContent=s.busy.map(j=>name(j)+'：'+j.op+' ← '+j.inputs.join(' '+signs[j.operator]+' ')).join('；')||'無';
     r.insertCell().textContent=s.writeback.map(w=>w.register+' = '+w.value).join('；')||'無';
   }
   q('results').hidden=false;
}
function down(bytes,filename,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([bytes],{type}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
q('save').onclick=()=>{if(result)down(JSON.stringify(result,null,2),'hls-project-result.json','application/json');};
q('save-control-project').onclick=()=>{
 if(result?.control)down(encodeControlProject(result.project,controlLedger.snapshot()),'u2-control-project-v1.json','application/json');
};
q('open-control-project').onchange=async(ev)=>{
 const input=ev.currentTarget,file=input.files?.[0];
 if(!file)return;
 input.disabled=true;
 const status=q('control-project-status');
 try{
  if(file.size>maxBytes)throw Error('專案檔超過大小限制。');
  const verified=decodeControlProject(await file.text());
  // All validation and recomputation succeeded before touching the current project.
  const p=verified.project;
  set(inputRows(p.ops));q('mode').value='control';q('mode').onchange();
  q('adders').value=p.counts.ADD;q('multipliers').value=p.counts.MUL;
  replaying=verified;
  try{q('project').requestSubmit();}finally{replaying=null;}
  status.textContent='專案已開啟，並重新計算排程。';
 }catch(err){status.textContent='未開啟；目前工作未變更。'+err.message;}
 finally{input.value='';input.disabled=false;}
};
set([undefined]);
function inputRows(v){return v.map(o=>[o.id,o.kind,o.left,o.right,String(o.duration)]);}
function sameExample(rows){return JSON.stringify(inputRows(rows))===JSON.stringify(l11);}
async function copySchedule(mode){
 if(!result||(mode==='hu'?!huData:mode==='force'?!forceData:mode==='ilp'?!ilpData:!windowData))return;
 const url=shareBase();
 if(sameExample(result.project.ops))url.searchParams.set('example','l11');
 else url.searchParams.set('state',JSON.stringify(inputRows(result.project.ops)));
 if(mode==='hu'){
  url.searchParams.set('mode','hu');
  url.searchParams.set('units',result.project.units);
  url.searchParams.set('beat',huBeat);
  if(huOp)url.searchParams.set('op',huOp);
 }else if(mode==='force'){
  const {data}=forceData;
  url.searchParams.set('mode','force');
  url.searchParams.set('deadline',data.before.horizon);
  url.searchParams.set('op',data.focus);url.searchParams.set('beat',data.beat);
  if(forceLoad)url.searchParams.set('view','load');
 }else if(mode==='ilp'){
  const {data,selected}=ilpData;
  for(const [key,v] of Object.entries({mode,deadline:data.deadline,alu:data.capacities.ADD,mul:data.capacities.MUL,op:selected}))url.searchParams.set(key,v);
  if(ilpVars)url.searchParams.set('view','vars');
 }else {
  if(windowData.binding)url.searchParams.set('mode','binding');
  url.searchParams.set('op',selectedWindow);
 }
 q('share-link').value=url.href;
 try{
  await navigator.clipboard.writeText(url.href);
  q('share-status').textContent=mode==='hu'?'已複製運算、單元數、目前拍次與選取狀態。':mode==='force'?'已複製運算、期限、固定拍及目前的檢視。':mode==='ilp'?'已複製運算、期限、資源和檢視。':'已複製運算與目前選中的節點。';
  q('share-fallback').hidden=true;
 }catch{
  q('share-status').textContent='請手動複製下面的連結。';
  q('share-fallback').hidden=false;q('share-link').value=url.href;q('share-link').select();
 }
}
q('share-windows').onclick=()=>copySchedule('windows');
q('share-hu').onclick=()=>copySchedule('hu');
q('share-force').onclick=()=>copySchedule('force');
q('share-ilp').onclick=()=>copySchedule('ilp');
function openShare(){
 try{
  const directControl=controlLink(params);
  if(params.has('state')){
   const src=params.get('state');
   if(src.length>7500)throw Error('分享網址資料太長。');
   const list=JSON.parse(src);
   if(!Array.isArray(list)||!list.length||list.length>32||list.some(r=>!Array.isArray(r)||r.length!==5||r.some(x=>typeof x!=='string'||x.length>24)))throw Error('分享網址的運算資料不完整。');
   set(list);q('mode').value='windows';q('mode').onchange();
  }else if(directControl?.preset){
   set(directControl.preset);
   q('mode').value='control';q('mode').onchange();
  }else if(params.get('example')==='l11'){
   q('example-windows').click();
  }else return;
  const op=params.get('op');
  if(directControl){
   q('mode').value='control';q('mode').onchange();
   q('adders').value=directControl.counts.ADD;q('multipliers').value=directControl.counts.MUL;
   linkedControl=directControl;
  }else if(params.get('mode')==='hu'){
   q('mode').value='hu';q('mode').onchange();
   const units=Number(params.get('units'));
   q('hu-units').value=Number.isInteger(units)&&units>=1&&units<=4?units:3;
   linkedHu={op,beat:Number(params.get('beat'))};
  }else if(params.get('mode')==='force'){
   q('mode').value='force';q('mode').onchange();
   const deadline=Number(params.get('deadline'));
   if(Number.isInteger(deadline)&&deadline>=1&&deadline<=256)q('force-deadline').value=deadline;
   linkedForce={op,beat:Number(params.get('beat')),view:params.get('view')};
  }else if(params.get('mode')==='ilp'){
   q('mode').value='ilp';q('mode').onchange();
   const numeric=(key,min,max,fall)=>{
    const n=Number(params.get(key));return params.has(key)&&Number.isInteger(n)&&n>=min&&n<=max?n:fall;
   };
   q('force-deadline').value=numeric('deadline',1,256,4);
   q('adders').value=numeric('alu',0,4,2);q('multipliers').value=numeric('mul',0,4,2);
   linkedIlp={op,view:params.get('view')};
  }else {
   if(params.get('mode')==='binding'){q('mode').value='binding';q('mode').onchange();}
   selectedWindow=op??(params.get('example')==='l11'?'v6':null);
  }
  try{q('project').requestSubmit();}finally{linkedHu=null;linkedForce=null;linkedIlp=null;linkedControl=null;}
 }catch(e){q('status').classList.add('err');q('status').textContent=e.message;}
}
openShare();
}
