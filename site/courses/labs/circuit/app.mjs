import {u5DelayLesson,delayFixture} from './timing-delay-entry.mjs?v=1';
import {u5FramesLesson,framesFixture} from './timing-frames-entry.mjs?v=1';
import {findMosDevice,bindMosDevices,mosDeviceSelector} from './mos-device-link.mjs';
import {mountTemplatePicker} from './template-picker.mjs?v=grouped-1';
import {mountB5} from './b5-panel.mjs?v=u7-4bit-1';
import {mountU7} from './u7-panel.mjs?v=u7-compact-1';
import {b5Lesson} from './b5-project.mjs';
import {mountWaveMeasure} from './wave-measure.mjs';
import {mountDCSweep} from './dc-panel.mjs?v=wave-scope-1';
import {mountTgP16} from './tg-p16-panel.mjs';
import {mountMux49} from './mux49-panel.mjs';
import {mountA4RC} from './a4-panel.mjs';
import {mountA6Dff} from './a6-panel.mjs';
import {mountU6Evidence} from './u6-report.mjs';
import {atpgProject,replay} from './atpg-replay.mjs?v=u7-4bit-1';
import {atpgURL} from './atpg-entry.mjs';
import {netView} from './net-view.mjs?v=u7-4bit-1';
import {legacyNetId,legacyNetKey,practiceURL} from './net-entry.mjs';
import {mountCAD} from './cad-view.mjs?v=u7-4bit-1';
import {flowEntry} from './flow-entry.mjs';
import {routingEntry} from './routing-entry.mjs';
import {mountScan} from './scan-panel.mjs?v=bist-shared-1';
import {placementEntry} from './placement-entry.mjs';
import {openEntry,persistEntry,lessonProject} from './lesson.mjs?v=timing-delay-1';
import {kinds,templates,preset,emptyProject,validate,atpgLimitReason,hyperedges,spiceProject,waveData} from './project.mjs?v=u7-4bit-1';
import {modelOf,transistorDiagram,supported,schematicSupported,compoundModelOf,compoundTransistorDiagram} from './transistor-view.mjs?v=compound-mos-1';
import {gateLayout,gateTop,gateSection,compoundLayout,compoundLayoutTop,compoundLayoutSection} from './gate-layout.mjs?v=compound-layout-1';
import {diagram,diagramLayout,plot,waveCsv} from './view.mjs?v=u7-4bit-1';
import {escape as x} from '../../../vlsi-test/circuit-editor/schematic.mjs';
const $=id=>document.getElementById(id), option=(key,label)=>'<option value="'+x(key)+'">'+x(label)+'</option>';
const list=(items=>items.map(([key,label])=>option(key,label)).join(''));
const key='principle-circuit-workbench.v1', history=[];
const entry=openEntry(new URLSearchParams(location.search),()=>localStorage,key);
const waveExamples=new Map([['a6-dff','a6-dff'],['tg-p16','tg-p16'],['mux49','mux49'],['a4-coupling','a4-rc']]);
let waveExample=waveExamples.get(new URLSearchParams(location.search).get('analysis'))??null,waveDockOpen=true,waveView='tran';
let p=entry.project,revision=0,selected=null,wireFrom=null,editingOpen=true,waveOpen=false,analysisTool=null,diagramFocus=false,mainFigure='schematic',otherFigure=null;
let layoutCut="p",layoutStage=0,inspectPart=null,inspectDevice=null,mosFigure=null,mosModel=null;
let placing=false,gesture=null,suppressClick=false;
let waveMeasure={};
let liveWave=null,runSetup=null,selectedNet=null,activeReplay=null,traceStep=0;
let netChoice=entry.lesson&&!entry.u7Kind?legacyNetId(new URLSearchParams(location.search).get('net')):null;
const notify=(s,bad=false)=>{$('notice').textContent=s;$('notice').classList.toggle('error',bad);};
function attempt(fn){try{return fn();}catch(e){notify(e.message,true);}}
function persist(){return persistEntry(entry.lesson,()=>localStorage,key,p);}
const dcSweep=mountDCSweep($('dc-sweep'),()=>p,download,{result:$('dc-result'),onShow(){waveView='dc';syncToolPanels();}});
const tgP16=mountTgP16($('tg-p16'),download);
const mux49=mountMux49($('mux49'),download);
const a4RC=mountA4RC($('a4-rc'),download);
const a6DFF=mountA6Dff($('a6-dff'),download);
mountU6Evidence($('cad-u6-evidence'),{download,query:new URLSearchParams(location.search)});
const named=(n)=>n.name+' · '+n.type;
function track(candidate,layoutOnly=false){
 history.push({candidate,layoutOnly});if(history.length>30)history.shift();
}
function layoutChange(candidate,msg,remember=true){
 validate(candidate);
 if(remember)track(p,true);
 p=candidate;
 $('undo').disabled=!history.length;
 draw();
 const saved=persist();
 notify(msg+(saved?'':' 此裝置未能自動儲存，請下載 JSON。'));
}
function replace(candidate,msg,{remember=true}={}){
 validate(candidate);
 if(remember)track(p);
 p=candidate; revision++; wireFrom=null; liveWave=null; runSetup=null;
 if(selectedNet&&!p.nodes.some(n=>n.id===selectedNet)){selectedNet=null;if(analysisTool==='signal')analysisTool=null;}
 syncToolPanels();
 const saved=persist();
 clearReplay(); $('wave-result').replaceChildren();cad.invalidate();scan.invalidate();dcSweep.invalidate();
 render();
 if(analysisTool==="cad"||otherFigure==="cad"||mainFigure==="cad")cad.open();
 notify(msg+(saved?'':' 此裝置未能自動儲存，請下載 JSON。'));
}
const update=(fn,msg,opt)=>attempt(()=>{const c=structuredClone(p);fn(c);replace(c,msg,opt);});
const b5=mountB5($('b5-editable'),entry.lessonKind===b5Lesson,{current:()=>p,update,replace});
let u7DockOpen=Boolean(entry.u7Kind);
const u7=mountU7($('u7-editable'),entry.u7Kind,new URLSearchParams(location.search),{current:()=>p,update,replace});
function refreshInspector(){
 const stem=p.nodes.filter(n=>n.type!=='OUTPUT');
 if(!p.nodes.some(n=>n.id===selected))selected=p.nodes.find(n=>!['INPUT','OUTPUT'].includes(n.type))?.id??p.nodes[0]?.id??null;
 $('pick').innerHTML=list(p.nodes.map(n=>[n.id,named(n)]));$('pick').value=selected??'';$('pick').disabled=!selected;
 $('parts').innerHTML=p.nodes.filter(n=>n.id===selected).map(n=>'<div class="part" data-node="'+n.id+'"><div class="parthead"><strong>'+x(n.type)+'</strong><button type="button" data-remove="'+n.id+'" aria-label="移除 '+x(n.name)+'">移除</button></div>'+
   '<label>名稱<input maxlength="14" data-name value="'+x(n.name)+'" aria-label="'+x(n.name)+' 的名稱"></label>'+
   '<div class="pinrow">'+n.pins.map((source,j)=>'<label>'+x(kinds[n.type][j])+'<select data-pin="'+j+'" aria-label="'+x(n.name+' '+kinds[n.type][j]+' 接線')+'">'+option('','未接')+
     list(stem.filter(q=>q.id!==n.id).map(q=>[q.id,named(q)]))+'</select></label>').join('')+'</div></div>').join('')||'<p>先加入輸入與輸出，再選擇中間的電路元件。</p>';
 $('parts').querySelectorAll('[data-pin]').forEach(el=>{el.value=p.nodes.find(n=>n.id===el.closest('[data-node]').dataset.node).pins[Number(el.dataset.pin)]??'';});
}
function render(){
 b5.refresh();
 u7.refresh();
 dcSweep.refresh();
 const {ins}=validate(p);
 $('title').value=p.title;
 $('undo').disabled=!history.length;
 refreshInspector();
 $('bits').innerHTML=ins.map(n=>'<label>'+x(n.name)+' 初值<select data-bit="'+n.id+'">'+option(0,'0')+option(1,'1')+'</select></label>').join('');
 $('bits').querySelectorAll('[data-bit]').forEach(el=>{el.value=String(p.bits[el.dataset.bit]);});
 $('stimulus').innerHTML=option('','不切換')+list(ins.map(n=>[n.id,n.name]));$('stimulus').value=p.stimulus??'';
 $('load-ff').value=p.load;
 $('pulse').value=p.pulse??'step';
 const watched=p.probes??[], internals=p.nodes.filter(n=>!['INPUT','OUTPUT'].includes(n.type));
 $('probe-select').innerHTML=list(internals.filter(n=>!watched.includes(n.id)).map(n=>[n.id,n.name]));
 $('probe-add').disabled=watched.length>=4||!$('probe-select').options.length;
 $('probes').innerHTML=watched.map(id=>'<button type="button" data-probe-remove="'+id+'">移除 '+x(p.nodes.find(n=>n.id===id).name)+' 探針</button>').join('');
 const old=$('site').value;
 $('site').innerHTML=list(p.nodes.flatMap(n=>[
   ...(n.type==='OUTPUT'?[]:[[n.id,n.name+' 輸出線']]),
   ...(n.type==='MUX'?[]:n.pins.flatMap((from,j)=>from?[[n.id+':'+j,n.name+'／'+kinds[n.type][j]+' 分支']]:[]))
 ]));
 if([...$('site').options].some(op=>op.value===old))$('site').value=old;
 else if(entry.lessonKind==='atpg'&&p.nodes.some(n=>n.id==='n5'&&n.type==='AND'))$('site').value='n5:1';
 else if(entry.lesson&&p.nodes.some(n=>n.id==='g2'&&n.type==='AND'))$('site').value='g2';
 else if(p.nodes.some(n=>n.id==='m'&&n.type==='MUX'))$('site').value='m';
 const atpgReason=atpgLimitReason(p);
 $('atpg-limit').hidden=!atpgReason;$('atpg-limit').textContent=atpgReason??'';
 for(const id of ['site','fault','test-run'])$(id).disabled=Boolean(atpgReason);
 $('trace-empty').textContent=atpgReason??'在右側設定故障，按「找測試向量」後，即可在這裡看每一步的電路圖。';
 draw();renderSignal();renderNet();
 $('net-result').innerHTML='<div class="scroll"><table><caption>由目前電路生成</caption><thead><tr><th>驅動端</th><th>接收腳位數</th><th>接收腳位</th></tr></thead><tbody>'+
    hyperedges(p).map(e=>'<tr><td>'+x(e.driver)+'</td><td>'+e.sinks.length+'</td><td>'+x(e.sinks.map(s=>s.component+'／'+s.pin).join('、')||'未連接')+'</td></tr>').join('')+'</tbody></table></div>';
}
function renderNet(){
 const nets=hyperedges(p);
 if(!nets.some(n=>n.id===netChoice))netChoice=nets.find(n=>n.sinks.length)?.id??nets[0]?.id??null;
 $('net-pick').innerHTML=list(nets.map(e=>[e.id,e.driver]));
 $('net-pick').value=netChoice??'';
 $('net-pick').disabled=!netChoice;
 const view=netView(p,netChoice,{lesson:entry.lesson&&!entry.u7Kind});
 const edge=view?.edge;
 $('net-note').textContent=edge?edge.driver+' 的輸出接到 '+edge.sinks.length+' 個腳位。':'先加一個輸入或邏輯閘，再選它的輸出網路。';
 $('net-figure').innerHTML=edge?'<div class="net-readable" aria-label="同一條超邊"><p class="net-source"><span>驅動端</span> <strong>'+x(edge.driver)+'</strong></p>'+
  '<ul aria-label="接收腳位">'+(edge.sinks.length?edge.sinks.map(s=>'<li><span aria-hidden="true">↳</span> <strong>'+x(s.component)+'</strong><span class="net-pin">'+x(s.pin)+'</span></li>').join(''):'<li>沒有接收腳位</li>')+'</ul></div>':'';
 $('net-svg').disabled=!view;
 const original=entry.lesson&&!entry.u7Kind&&legacyNetKey(netChoice);
 $('net-share').hidden=!original;
 if(original)$('net-share-url').href=practiceURL(original);
}
function inspectNet(id){
 netChoice=id;selectedNet=id;renderNet();draw();if(liveWave&&waveOpen)paintWave();
}
$('net-pick').onchange=()=>inspectNet($('net-pick').value);
$('net-copy').onclick=async()=>{
 const a=$('net-share-url');
 try{await navigator.clipboard.writeText(a.href);notify('已複製原課文小例的目前網路連結。');}
 catch{a.focus();notify('無法自動複製。可長按「原課文小例的此網路連結」複製網址。');}
};
$('net-svg').onclick=()=>attempt(()=>{const v=netView(p,netChoice,{lesson:entry.lesson&&!entry.u7Kind});if(v)download(v.name,v.graphic,'image/svg+xml');});
function draw(){
 const editing=editingOpen;
 if(!editing)placing=false;
 if(mainFigure==='transistor'||otherFigure==='transistor')paintTransistors();
 if(mainFigure==='layout'||otherFigure==='layout')paintLayout();
 $('canvas-tools').hidden=!editing;
 $('place-part').setAttribute('aria-pressed',String(placing));
 $('place-part').textContent=placing?'取消放置':'放到圖上';
 $('diagram').toggleAttribute('data-placing',placing);
 $('diagram').innerHTML=diagram(p,{interactive:editing,selected,source:wireFrom,probe:!editing&&(waveOpen||analysisTool==='net'),selectedNet:analysisTool==='net'?netChoice:selectedNet,netInspect:analysisTool==='net'});
 const drawing=$('diagram'), large=p.nodes.length>24;
 drawing.toggleAttribute('data-large-schematic',large);
 if(large)drawing.style.setProperty('--diagram-native',drawing.querySelector('svg').getAttribute('width')+'px');
 $('schematic-scroll-note').hidden=!large;
 $('wire-status').hidden=!editing||!wireFrom;
 $('wire-status').textContent=wireFrom?'已選 '+(p.nodes.find(n=>n.id===wireFrom)?.name??'')+' 的輸出腳，請點要接的輸入腳。按 Esc 取消。':'';
 $('connection-help').textContent=editing?(placing?'在格線畫布上點一下放元件。按 Esc 取消。':'拖動元件，或從輸出腳拉到輸入腳。也可依序點兩個腳位。'):analysisTool==='net'?'點網線可查看它接到哪些腳位。':waveOpen?'點網線可對照波形。':'點「組電路」可編輯接線。';
}
function linkedMosModel(){
 try{const n=p.nodes.find(n=>n.id===inspectPart);return supported.has(n?.type)?modelOf(p,inspectPart):compoundModelOf(p,inspectPart);}catch{return null;}
}
function markMosDevice(model=linkedMosModel()){
 const device=findMosDevice(model,inspectDevice);
 if(!device)inspectDevice=null;
 for(const id of ['transistor-drawing','layout-top','layout-cut'])bindMosDevices($(id),model,inspectDevice);
 const label=device?(device.stage===undefined?'':'第 '+(device.stage+1)+' 級 · ')+device.type+' · 閘極 '+device.gate+' · '+(device.side==='p'?'A–A′':'B–B′')+' 剖面':'';
 $('transistor-device-status').textContent=label;
 $('layout-device-status').textContent=label;
}
function pickMosDevice(root,event){
 const node=event.target.closest(mosDeviceSelector(root));
 if(!node||!root.contains(node))return false;
 const id=node.dataset.cmosDevice??node.dataset.device,model=linkedMosModel();
 const device=findMosDevice(model,id);
 if(!device)return false;
 const cutChanged=layoutCut!==device.side||layoutStage!==(device.stage??0);
 inspectDevice=id;layoutCut=device.side;layoutStage=device.stage??0;
 if(cutChanged&&root.id!=='layout-cut'&&(mainFigure==='layout'||otherFigure==='layout'))paintLayout();
 markMosDevice(model);
 if(event.type==='keydown'&&!node.isConnected){
  const replacement=[...root.querySelectorAll(mosDeviceSelector(root))].find(n=>(n.dataset.device??n.dataset.cmosDevice)===id);
  replacement?.focus({preventScroll:true});
 }
 return true;
}
function registerMosPick(root,fallback){
 root.addEventListener('click',e=>{if(!pickMosDevice(root,e))fallback?.(e.target);});
 root.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  if(pickMosDevice(root,e)){e.preventDefault();return;}
  if(fallback&&e.target.closest('[data-layout-cut]')){e.preventDefault();fallback(e.target);}
 });
}
function paintTransistors(){
 const choices=p.nodes.filter(n=>schematicSupported.has(n.type));
 const picker=$('transistor-select');
 if(!choices.some(n=>n.id===inspectPart))inspectPart=choices.find(n=>n.id===selected)?.id??choices[0]?.id??null;
 picker.innerHTML=list(choices.map(n=>[n.id,named(n)]));picker.disabled=!inspectPart;picker.value=inspectPart??'';
 mosModel=mosFigure=null;
 let message='這張圖與 CMOS 模擬共用網表。每張圖看一個閘，連到的輸入名稱沿用你的電路。';
 if(!inspectPart)message='先在電路圖放入並接好 NOT、NAND、NOR、AND 或 OR。';
 else try{
  const active=p.nodes.find(n=>n.id===inspectPart);
  if(supported.has(active.type)){mosModel=modelOf(p,inspectPart);mosFigure=transistorDiagram(mosModel,window.CmosSchematic);}
  else {
   mosModel=compoundModelOf(p,inspectPart);mosFigure=compoundTransistorDiagram(mosModel,window.CmosSchematic);
   message='這兩級接線取自你的模擬網表。級間 '+mosModel.link.net+' 是第一級輸出、也是第二級反相器的輸入。可對照兩個教學版圖單元，不是可送製版圖。';
  }
 }
 catch(e){message=e.message;}
 $('transistor-note').textContent=message;
 $('transistor-drawing').hidden=!mosFigure;
 $('transistor-drawing').innerHTML=mosFigure??'';
 $('transistor-svg').disabled=$('transistor-net').disabled=!mosFigure;
 $('transistor-layout').disabled=!mosFigure;
 $('transistor-drawing').toggleAttribute('data-mos-compound',!!mosModel?.stages);
 markMosDevice(mosModel);
}
$('transistor-select').onchange=e=>{inspectDevice=null;layoutStage=0;inspectPart=e.target.value;paintTransistors();if(mainFigure==='layout'||otherFigure==='layout')paintLayout();if(waveOpen&&liveWave)paintWave();};
$('transistor-svg').onclick=()=>{if(mosFigure)download('cmos-transistor.svg',mosFigure,'image/svg+xml');};
$('transistor-net').onclick=()=>{if(mosModel)download('cmos-workbench.cir',mosModel.deck,'text/plain');};
$('transistor-wave').onclick=()=>{otherFigure=null;returnToProjectWave();analysisTool=null;showWave(true);$('wave-settings').open=true;};
function paintLayout(){
 const choices=p.nodes.filter(n=>schematicSupported.has(n.type));
 const current=choices.find(n=>n.id===inspectPart)??choices.find(n=>n.id===selected)??choices[0];
 const selector=$('layout-device');
 selector.innerHTML=list(choices.map(n=>[n.id,named(n)]));
 selector.disabled=!current;selector.value=current?.id??'';
 if(current)inspectPart=current.id;
 let model=null, info='';
 try{
  if(current&&!supported.has(current.type)){
   model=compoundLayout(p,current.id);
   info=model.title+' · 兩個相連的教學單元，非可送製版圖。點各級切線看剖面。';
  }else{
   model=gateLayout(p,current?.id);info=model.title+' · '+model.kind+' 的教學示意，不是可送製的版圖。點切線切換剖面。';
  }
 }
 catch(e){info=e.message;}
 $('layout-note').textContent=info;
 $('layout-controls').hidden=!current;
 for(const key of ['top','cut-title','cut'])$('layout-'+key).hidden=!model;
 document.querySelectorAll('[data-cut-select]').forEach(b=>{b.disabled=!model;});
 if(!model){$('layout-top').replaceChildren();$('layout-cut').replaceChildren();markMosDevice(null);return;}
 const compound=!!model.tiles;
 $('layout-top').toggleAttribute('data-layout-compound',compound);
 $('layout-top').innerHTML=compound?compoundLayoutTop(model,layoutStage,layoutCut):gateTop(model,layoutCut);
 $('layout-cut').innerHTML=compound?compoundLayoutSection(model,layoutStage,layoutCut):gateSection(model,layoutCut);
 $('layout-cut-title').textContent=(compound?'第 '+(layoutStage+1)+' 級 · ':'')+(layoutCut==='p'?'A–A′ 剖面 · PMOS':'B–B′ 剖面 · NMOS');
 document.querySelectorAll('[data-cut-select]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cutSelect===layoutCut)));
 markMosDevice();
}
function cutAction(target){
 const cut=target.closest('[data-layout-cut]');
 if(!cut)return;
 const stage=cut.closest('[data-layout-stage]'),model=linkedMosModel();
 layoutStage=Number(stage?.dataset.layoutStage??0);layoutCut=cut.dataset.layoutCut;
 const chosen=findMosDevice(model,inspectDevice);
 if(chosen?.side!==layoutCut||(chosen?.stage??0)!==layoutStage)inspectDevice=null;
 paintLayout();
 const view=$('layout-top').querySelector('[data-layout-stage="'+layoutStage+'"]')??$('layout-top');
 view.querySelector('[data-layout-cut="'+layoutCut+'"]')?.focus({preventScroll:true});
}
registerMosPick($('layout-top'),cutAction);
registerMosPick($('layout-cut'));
registerMosPick($('transistor-drawing'));
$('layout-device').onchange=e=>{inspectDevice=null;layoutStage=0;inspectPart=e.target.value;paintLayout();if(mainFigure==='transistor'||otherFigure==='transistor')paintTransistors();};
$('layout-controls').onclick=e=>{if(e.target.dataset.cutSelect){layoutCut=e.target.dataset.cutSelect;if(findMosDevice(linkedMosModel(),inspectDevice)?.side!==layoutCut)inspectDevice=null;paintLayout();}};
$('transistor-layout').onclick=$('layout-split').onclick=()=>{
 mainFigure='layout';otherFigure='transistor';analysisTool=null;editingOpen=false;
 syncToolPanels();draw();
};
$('pick').onchange=e=>{selected=e.target.value;render();};
function renderSignal(){
 if(!selectedNet)return;
 const edge=hyperedges(p).find(n=>n.id===selectedNet);
 if(!edge)return;
 $('signal-title').textContent=edge.driver+' 網線';
 $('signal-state').textContent=liveWave?'已在波形標出這條線。':'按「模擬目前設定」後顯示這條線的波形。';
 const li=words=>{const item=document.createElement('li');item.textContent=words;return item;};
 $('signal-pins').replaceChildren(...(edge.sinks.length?edge.sinks.map(pin=>li(pin.component+'／'+pin.pin)):[li('未連接')]));
}
$('signal-close').onclick=()=>{analysisTool=null;syncToolPanels();$('diagram').querySelector('[data-probe-net="'+selectedNet+'"]')?.focus({preventScroll:true});};
function activate(target){
 const hit=target.closest('[data-probe-net]');
 if(hit){
  if(analysisTool==='net'){inspectNet(hit.dataset.probeNet); $('diagram').querySelector('[data-probe-net="'+selectedNet+'"]')?.focus({preventScroll:true});return;}
  selectedNet=hit.dataset.probeNet;analysisTool='signal';
  syncToolPanels();draw();renderSignal();if(liveWave)paintWave();
  $('diagram').querySelector('[data-probe-net="'+selectedNet+'"]')?.focus({preventScroll:true});
  return;
 }
 if(!editingOpen)return;
 const click=target.closest('[data-terminal],[data-component]');if(!click)return;
 const {id,terminal,pinIndex}=click.dataset;
 const n=p.nodes.find(n=>n.id===id);if(!n)return;
 selected=id;
 const focus=()=>{const selector=terminal?'[data-terminal="'+terminal+'"][data-id="'+id+'"]'+(pinIndex===undefined?'':'[data-pin-index="'+pinIndex+'"]'):'[data-component][data-id="'+id+'"]';$('diagram').querySelector(selector)?.focus({preventScroll:true});};
 if(terminal==='out'){wireFrom=wireFrom===id?null:id;render();focus();return;}
 if(terminal==='in'&&wireFrom){
   const src=wireFrom;
   update(c=>{c.nodes.find(item=>item.id===id).pins[Number(pinIndex)]=src;},'已接線：'+p.nodes.find(item=>item.id===src).name+' 接到 '+n.name+'。');
   if(wireFrom)render();
   focus();return;
 }
 if(terminal==='in')notify('先選要接過來的輸出腳；也可在元件設定直接選來源。');
 render();focus();
}
const board=$('diagram');
const point=(e,transform)=>{const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(transform);return [x,y];};
const clampTo=(value,lo,hi)=>Math.max(lo,Math.min(hi,Math.round(value)));
const freezeLayout=c=>{for(const [id,xy] of diagramLayout(p).points)c.nodes.find(n=>n.id===id).xy=[...xy];};
function movePart(id,xy){
 if(!p.nodes.some(n=>n.id===id))return;
 const c=structuredClone(p);freezeLayout(c);
 c.nodes.find(n=>n.id===id).xy=[...xy];selected=id;
 attempt(()=>layoutChange(c,'已移動元件，接線不變。'));
}
const pinSelector='[data-terminal]';
board.addEventListener('pointerdown',e=>{
 suppressClick=false;
 if(!editingOpen||placing||gesture||e.button!==0)return;
 const target=e.target.closest(pinSelector+', [data-component]');
 const svg=board.querySelector('svg'),ctm=svg?.getScreenCTM();
 if(!target||!ctm)return;
 const transform=ctm.inverse(),start=point(e,transform);
 const {id,terminal,pinIndex}=target.dataset;
 const {points,W,H}=diagramLayout(p);
 const dot=target.querySelector('.terminal-hit');
 const origin=points.get(id);
 gesture={pointer:e.pointerId,target,id,terminal,pinIndex,transform,start,client:[e.clientX,e.clientY],origin,view:[W,H],
  anchor:dot?[origin[0]+Number(dot.getAttribute('cx')),origin[1]+Number(dot.getAttribute('cy'))]:null,active:false};
});
function pinUnder(e,g){
 const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest(pinSelector);
 return hit&&board.contains(hit)&&hit.dataset.id!==g.id&&hit.dataset.terminal!==g.terminal?hit:null;
}
board.addEventListener('pointermove',e=>{
 const g=gesture;if(!g||g.pointer!==e.pointerId||!editingOpen)return;
 if(!g.active){
  if(Math.hypot(e.clientX-g.client[0],e.clientY-g.client[1])<5)return;
  g.active=true;board.setPointerCapture(e.pointerId);
 }
 e.preventDefault();
 const [a,b]=point(e,g.transform);
 if(g.terminal){
  const hit=pinUnder(e,g);
  board.querySelector('.wire-target')?.classList.remove('wire-target');
  hit?.classList.add('wire-target');
  const [x,y]=g.anchor,mid=(x+a)/2;
  board.querySelector('[data-wire-preview]')?.setAttribute('d','M'+x+' '+y+'H'+mid+'V'+b+'H'+a);
 }else{
  g.xy=[clampTo(g.origin[0]+a-g.start[0],18,g.view[0]-122),clampTo(g.origin[1]+b-g.start[1],24,g.view[1]-54)];
  board.setAttribute('data-dragging','');
  board.innerHTML=diagram(p,{interactive:true,selected:g.id,move:{id:g.id,xy:g.xy},view:g.view});
 }
});
function finishGesture(e,accept){
 const g=gesture;if(!g||g.pointer!==e.pointerId)return;
 gesture=null;
 if(!g.active)return;
 suppressClick=true;
 board.removeAttribute('data-dragging');
 const hit=accept&&g.terminal?pinUnder(e,g):null;
 if(accept&&!g.terminal&&g.xy){
  movePart(g.id,g.xy);
  $('pick').value=g.id;
  // Update component inspector while retaining the live analysis results.
  refreshInspector();
 }else if(hit){
  const out=g.terminal==='out'?g.id:hit.dataset.id;
  const sink=g.terminal==='in'?g.id:hit.dataset.id;
  const pin=Number(g.terminal==='in'?g.pinIndex:hit.dataset.pinIndex);
  selected=sink;wireFrom=null;
  if(p.nodes.find(n=>n.id===sink)?.pins[pin]!==out){
   update(c=>{c.nodes.find(n=>n.id===sink).pins[pin]=out;},'接線已更新。');
  }
  draw();
 }else{
  if(g.terminal)wireFrom=null;
  draw();
 }
}
board.addEventListener('pointerup',e=>finishGesture(e,true));
board.addEventListener('pointercancel',e=>finishGesture(e,false));
board.addEventListener('lostpointercapture',e=>finishGesture(e,false));
window.addEventListener('pointerup',e=>{if(gesture&&!board.contains(e.target))finishGesture(e,false);});
board.onclick=e=>{
 if(suppressClick){suppressClick=false;return;}
 if(placing&&editingOpen&&e.target.closest('svg')){
  const t=board.querySelector('svg').getScreenCTM()?.inverse();
  if(!t)return;
  const [x,y]=point(e,t),{W,H}=diagramLayout(p);
  const xy=[clampTo(x-52,18,W-122),clampTo(y-21,24,H-54)];
  placing=false;addPart($('canvas-kinds').value,xy);draw();return;
 }
 activate(e.target);
};
board.onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();activate(e.target);}
 if(e.key==='Escape'&&wireFrom){e.preventDefault();const id=wireFrom;wireFrom=null;draw();board.querySelector('[data-terminal=out][data-id="'+id+'"]')?.focus();}
};
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||(!placing&&!gesture))return;
 e.preventDefault();
 if(gesture)finishGesture({pointerId:gesture.pointer},false);
 placing=false;draw();$('place-part').focus({preventScroll:true});
});
$('scheme-svg').onclick=()=>{if(p.nodes.length)download('circuit.svg',diagram(p),'image/svg+xml');};
function download(name,data,type){
 const uri=URL.createObjectURL(new Blob([data],{type}));
 const a=document.createElement('a');
 a.href=uri;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(uri),1000);
}
$('kinds').innerHTML=list(Object.keys(kinds).map(k=>[k,({INPUT:'輸入端',OUTPUT:'輸出端',MUX:'2:1 傳輸閘 MUX'})[k]??k]));
mountTemplatePicker({
 select:$('templates'),button:$('load'),hint:$('template-help'),templates,
 loadBasic:id=>attempt(()=>{selected=null;replace(preset(id),'已載入範本，可用「復原上一步」回到原專案。');}),
 openCourse:url=>window.open(url,'_blank','noopener')
});
$('undo').onclick=()=>attempt(()=>{
 const step=history.pop();if(!step)return;
 if(step.layoutOnly){layoutChange(step.candidate,'已復原元件位置。',false);refreshInspector();}
 else replace(step.candidate,'已復原。',{remember:false});
});
$('save').onclick=()=>download('circuit-project.json',JSON.stringify(p,null,2),'application/json');
$('open').onclick=()=>$('file').click();
$('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';
 if(!f)return;
 try{if(f.size>100000)throw Error('專案檔案超過 100 KB。');replace(JSON.parse(await f.text()),'已開啟電路專案。');}catch(e){notify(e.message,true);}
};
$('title').onchange=e=>{const value=e.target.value.trim();update(c=>{c.title=value;},'專案名稱已更新。');e.target.value=p.title;};
function addPart(type,xy){return update(c=>{
 if(xy)freezeLayout(c);
 let n=1;while(c.nodes.some(q=>q.id==='p'+n||q.name.toUpperCase()===type+n))n++;
 const id='p'+n;
 selected=id;
 c.nodes.push({id,type,name:type+n,pins:kinds[type].map(()=>null),...(xy?{xy}:{})});
 if(type==='INPUT'){c.bits[id]=0;c.stimulus??=id;}
},'元件已加入。');}
$('add').onclick=()=>addPart($('kinds').value);
$('canvas-kinds').innerHTML=$('kinds').innerHTML;
$('place-part').onclick=()=>{placing=!placing;wireFrom=null;draw();};
$('new-board').onclick=()=>{placing=false;selected=null;attempt(()=>replace(emptyProject(),'已新建空白電路，可用「復原上一步」回到原專案。'));};
$('parts').addEventListener('change',e=>{
 const el=e.target,id=el.closest('[data-node]')?.dataset.node;
 if(!id)return;
 if(el.hasAttribute('data-name'))update(c=>{c.nodes.find(n=>n.id===id).name=el.value.trim();},'已重新命名。');
 if(el.hasAttribute('data-pin'))update(c=>{c.nodes.find(n=>n.id===id).pins[Number(el.dataset.pin)]=el.value||null;},'接線已更新，舊波形和測試結果已清除。');
 const selector=el.hasAttribute('data-name')?'[data-name]':'[data-pin="'+el.dataset.pin+'"]';
 const next=$('parts').querySelector('[data-node="'+id+'"] '+selector);
 if(next){const node=p.nodes.find(n=>n.id===id);next.value=el.hasAttribute('data-name')?node.name:node.pins[Number(el.dataset.pin)]??''; next.focus();}
});
$('parts').addEventListener('click',e=>{
 const id=e.target.dataset.remove;
 if(id)update(c=>{c.nodes=c.nodes.filter(n=>n.id!==id);c.nodes.forEach(n=>n.pins=n.pins.map(pin=>pin===id?null:pin));delete c.bits[id];if(c.probes)c.probes=c.probes.filter(probe=>probe!==id);if(c.stimulus===id)c.stimulus=null;},'元件與相關接線已移除，可復原。');
});
$('bits').onchange=e=>{const id=e.target.dataset.bit;if(id)update(c=>{c.bits[id]=Number(e.target.value);},'初值已更新，請重跑分析。');};
$('stimulus').onchange=e=>update(c=>{c.stimulus=e.target.value||null;},'切換端已更新，請重跑模擬。');
$('load-ff').onchange=()=>{const value=Number($('load-ff').value);update(c=>{c.load=value;},'輸出負載已更新，請重跑模擬。');$('load-ff').value=p.load;};
$('pulse').onchange=e=>update(c=>{c.pulse=e.target.value;},'輸入切換方式已更新，請重跑模擬。');
$('probe-add').onclick=()=>update(c=>{c.probes=[...(c.probes??[]),$('probe-select').value];},'已加探針；請重跑模擬。');
$('probes').onclick=e=>{const id=e.target.dataset.probeRemove;if(id)update(c=>{c.probes=c.probes.filter(probe=>probe!==id);},'已移除探針。');};
$('site').onchange=$('fault').onchange=clearReplay;
function exitCase(){
 const url=new URL(location.href);
 url.searchParams.delete('example');
 window.history.replaceState(window.history.state,'',url);
}
const cad=mountCAD({onExitCase:()=>{exitCase();if(analysisTool==='cad'&&otherFigure!=='cad')mainFigure='cad';syncToolPanels();},getProject:()=>p,download,entryStep:placementEntry(new URLSearchParams(location.search)),routingStart:routingEntry(new URLSearchParams(location.search)),flowStart:flowEntry(new URLSearchParams(location.search))});
const scan=mountScan($('scan'),{onExitCase:exitCase,getProject:()=>p,download,params:new URLSearchParams(location.search)});
const toolNames={test:'ATPG',net:'網表與超邊',cad:'擺放與繞線',scan:'掃描測試',signal:'網線'};
const figureNames={schematic:'電路圖',transistor:'電晶體圖',layout:'版圖與剖面',cad:'繞線圖',test:'ATPG 回溯圖'};
const figureIds={schematic:'schematic-main',transistor:'transistor-main',layout:'layout-main',cad:'cad-canvas',test:'trace-canvas'};
const figures=Object.keys(figureNames);
const syncToolPanels=()=>{
 const u7Visible=Boolean(entry.u7Kind)&&u7DockOpen&&!diagramFocus;
 $('u7-editable').hidden=!u7Visible;
 $('u7-dock-open').hidden=!entry.u7Kind||u7Visible||diagramFocus;
 const primary=diagramFocus?'schematic':mainFigure,secondary=diagramFocus?null:otherFigure;
 const waveVisible=waveOpen&&!diagramFocus&&(primary==='schematic'||primary==='transistor')&&!secondary;
 const waveSettings=waveVisible&&!waveExample&&!analysisTool&&waveDockOpen;
 const column=$('work-area'),side=!diagramFocus&&(Boolean(analysisTool)||editingOpen||u7Visible||waveSettings), wiringWithFrames=analysisTool==='scan'&&scan.isFrameView();
 $('wave-project-settings').hidden=!waveSettings;
 $('wave-open-settings').hidden=!waveVisible||Boolean(waveExample)||waveSettings;
 $('wave-lesson-results').hidden=!waveExample;
 for(const id of waveExamples.values())$(id).hidden=id!==waveExample;
 $('wave-result').hidden=Boolean(waveExample)||waveView==='dc';
 $('dc-result').hidden=Boolean(waveExample)||waveView!=='dc';
 $('wave').querySelector('.zoom-controls').hidden=Boolean(waveExample)||waveView==='dc';
 for(const kind of figures){
  const pane=$(figureIds[kind]), button=$('tab-'+kind);
  pane.hidden=kind!==primary&&kind!==secondary;
  pane.style.order=kind===secondary?'2':'1';
  button.tabIndex=kind===primary?0:-1;
  button.setAttribute('aria-selected',String(kind===primary));
 }
 $('figure-pages').classList.toggle('compared',Boolean(secondary));
 $('figure-other-label').hidden=$('figure-ratio-label').hidden=!secondary;
 $('figure-split').setAttribute('aria-pressed',String(Boolean(secondary)));
 $('figure-split').textContent=secondary?'結束對照':'分割對照';
 $('figure-other').innerHTML=list(figures.filter(kind=>kind!==primary).map(kind=>[kind,figureNames[kind]]));
 if(secondary)$('figure-other').value=secondary;
 $('bench-content').classList.toggle('has-scan',side&&analysisTool==='scan');
 column.classList.toggle('wave-layout',waveVisible);
 $('bench-content').classList.toggle('has-cad',side&&analysisTool==='cad');
 $('wave-resize').hidden=!waveVisible;
 $('analysis-tools').hidden=!side;
 $('active-tool-label').textContent=analysisTool?'：'+toolNames[analysisTool]:'';
 $('signal-detail').hidden=analysisTool!=='signal';
 $('bench-content').classList.toggle('has-analysis',side);
 $('bench-content').classList.toggle('has-editor',side&&editingOpen&&!wiringWithFrames);
 const state={edit:editingOpen,wave:waveVisible,test:analysisTool==='test',net:analysisTool==='net',cad:analysisTool==='cad',scan:analysisTool==='scan'};
 for(const button of document.querySelectorAll('[data-tool]')){
  const tab=button.dataset.tool;
  button.setAttribute('aria-pressed',String(state[tab]));$(tab).hidden=!state[tab]||(tab==='edit'&&wiringWithFrames);
 }
};
function activateFigure(kind){
 if(!figures.includes(kind))return;
 exitDiagramFocus();
 if(kind===otherFigure)otherFigure=mainFigure;
 mainFigure=kind;
 if(kind!=='schematic'){
  analysisTool=['transistor','layout'].includes(kind)?null:kind;editingOpen=false;wireFrom=null;
  if(kind==='cad'){cad.useProject();cad.open();}
 }
 syncToolPanels();draw();
}
for(const button of document.querySelectorAll('[data-figure]')){
 button.onclick=()=>activateFigure(button.dataset.figure);
 button.onkeydown=e=>{
  const index=figures.indexOf(button.dataset.figure);
  const i={ArrowLeft:(index+figures.length-1)%figures.length,ArrowRight:(index+1)%figures.length,Home:0,End:figures.length-1}[e.key];
  if(i===undefined)return;
  e.preventDefault();activateFigure(figures[i]);$('tab-'+figures[i]).focus({preventScroll:true});
 };
}
$('figure-split').onclick=()=>{
 exitDiagramFocus();
 otherFigure=otherFigure?null:mainFigure==='schematic'?'cad':mainFigure==='transistor'?'layout':mainFigure==='layout'?'transistor':'schematic';
 if(otherFigure==='cad'){cad.useProject();cad.open();}
 syncToolPanels();draw();
};
$('figure-other').onchange=e=>{
 otherFigure=e.target.value;
 if(otherFigure==='cad'){cad.useProject();cad.open();}
 if(otherFigure==='test'&&!activeReplay&&mainFigure==='schematic'){
  analysisTool='test';editingOpen=false;wireFrom=null;draw();
 }
 syncToolPanels();draw();
};
for(const [id,tool,focus] of [['cad-canvas-control','cad','cad-obstacle'],['trace-canvas-control','test','site']]){
 $(id).onclick=()=>{analysisTool=tool;editingOpen=false;wireFrom=null;syncToolPanels();draw();$(focus).focus({preventScroll:true});};
}
$('figure-ratio').oninput=e=>$('figure-pages').style.setProperty('--figure-share',e.target.value+'%');
$('diagram-focus').onclick=()=>{
 diagramFocus=!diagramFocus;
 $('diagram-focus').setAttribute('aria-pressed',String(diagramFocus));
 $('diagram-focus').textContent=diagramFocus?'返回工作台':'專注電路圖';
 syncToolPanels();
};
function exitDiagramFocus(){if(diagramFocus)$('diagram-focus').click();}
function closeToolMenu(focus=false){
 const menu=$('tool-options');
 if(!menu.open)return;
 menu.open=false;
 if(focus)menu.querySelector('summary').focus({preventScroll:true});
}
function showWave(want){
 waveOpen=want;
 if(want){editingOpen=false;wireFrom=null;}
 else if(analysisTool==='signal')analysisTool=null;
 syncToolPanels();draw();
}
$('u7-dock-open').onclick=()=>{u7DockOpen=true;syncToolPanels();$('u7-editable').querySelector('select')?.focus({preventScroll:true});};
$('wave-open-settings').onclick=()=>{waveDockOpen=true;analysisTool=null;syncToolPanels();$('wave-settings').querySelector('summary').focus({preventScroll:true});};
function returnToProjectWave(){
 if(waveExample){waveExample=null;const u=new URL(location.href);u.searchParams.delete('analysis');window.history.replaceState(window.history.state,'',u);}
 waveView='tran';waveDockOpen=true;
}
$('wave-project-return').onclick=()=>{returnToProjectWave();syncToolPanels();};
$('dock-close').onclick=()=>{
 waveDockOpen=false;
 u7DockOpen=false;
 editingOpen=false;analysisTool=null;wireFrom=null;
 syncToolPanels();draw();document.querySelector('[data-tool="edit"]').focus({preventScroll:true});
};
document.addEventListener('pointerdown',e=>{if(!$('tool-options').contains(e.target))closeToolMenu();});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.defaultPrevented||$('trace-dialog').open)return;
 if($('tool-options').open)closeToolMenu(true);
 else if(diagramFocus&&!wireFrom)exitDiagramFocus();
});
for(const button of document.querySelectorAll('[data-tool]'))button.onclick=()=>{
 const tab=button.dataset.tool;
 const fromFocus=diagramFocus;
 exitDiagramFocus();
 if(tab==='edit'){
  if(otherFigure==='schematic')otherFigure=mainFigure;
  mainFigure='schematic';
  editingOpen=fromFocus||!editingOpen;
  if(editingOpen&&!(analysisTool==='scan'&&scan.isFrameView()))analysisTool=null;
  wireFrom=null;
  syncToolPanels();draw();
 }else if(tab==='wave'){
  const fromOther=!['schematic','transistor'].includes(mainFigure)||Boolean(otherFigure);
  if(fromOther&&mainFigure!=='transistor')mainFigure='schematic';otherFigure=null;
  showWave(fromFocus||fromOther||!waveOpen);
 }else{
  analysisTool=analysisTool===tab&&!fromFocus?null:tab;
  editingOpen=false;wireFrom=null;
  closeToolMenu(true);
  if(analysisTool==='cad'){
   if(cad.inProject()){if(otherFigure==='cad')otherFigure=mainFigure;mainFigure='cad';}
   cad.open();
  }else if(analysisTool==='test'){
   if(otherFigure==='test')otherFigure=mainFigure;mainFigure='test';
  }else{
   mainFigure='schematic';if(otherFigure==='schematic')otherFigure=null;
  }
  syncToolPanels();draw();
  if(analysisTool==='scan')scan.open();
  if(analysisTool==='net'&&netChoice)inspectNet(netChoice);
 }
};
const area=$('work-area'), splitter=$('wave-resize');
const splitKey='principle-circuit-workbench.split.v1';
let splitPreference=43,drag=null;
try{const saved=Number(localStorage.getItem(splitKey));if(saved>=20&&saved<=80)splitPreference=saved;}catch{}
let split=splitPreference;
function saveSplit(){
 splitPreference=split;
 try{localStorage.setItem(splitKey,String(splitPreference));}catch{}
}
function sizeSplit(value){
 const total=area.getBoundingClientRect().width;
 const min=Math.min(43,270/total*100),max=Math.max(43,100-315/total*100);
 split=Math.max(Math.ceil(min),Math.min(Math.floor(max),Math.round(value)));
 area.style.setProperty('--wave-split',split+'%');
 splitter.setAttribute('aria-valuenow',String(split));
 splitter.setAttribute('aria-valuemin',String(Math.ceil(min)));
 splitter.setAttribute('aria-valuemax',String(Math.floor(max)));
 splitter.setAttribute('aria-valuetext','波形佔可用寬度約 '+split+'%');
}
splitter.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 drag={id:e.pointerId,x:e.clientX,split}; splitter.setPointerCapture(e.pointerId);
});
splitter.addEventListener('pointermove',e=>{
 if(drag?.id===e.pointerId)sizeSplit(drag.split+(e.clientX-drag.x)*100/area.getBoundingClientRect().width);
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])splitter.addEventListener(ev,()=>{if(drag&&ev==='pointerup')saveSplit();drag=null;});
splitter.addEventListener('dblclick',()=>{sizeSplit(43);saveSplit();});
splitter.addEventListener('keydown',e=>{
 const next={ArrowLeft:split-5,ArrowRight:split+5,Home:0,End:100,Enter:43};
 if(Object.hasOwn(next,e.key)){e.preventDefault();sizeSplit(next[e.key]);saveSplit();}
});
new ResizeObserver(()=>{if(area.clientWidth>=600)sizeSplit(splitPreference);}).observe(area);
for(const group of document.querySelectorAll('[data-zoom]')){
 const target=$(group.dataset.zoom), reset=group.querySelector('[data-zoom-reset]'), down=group.querySelector('[data-zoom-by="-25"]'), up=group.querySelector('[data-zoom-by="25"]');
 let percent=100;
 const set=value=>{
  percent=Math.max(50,Math.min(200,value));
  target.style.setProperty('--diagram-zoom',percent+'%');
  target.style.setProperty('--diagram-zoom-factor',percent/100);
  target.dataset.zoomed=String(percent!==100);
  reset.textContent=percent+'%';down.disabled=percent<=50;up.disabled=percent>=200;
 };
 down.onclick=()=>set(percent-25);up.onclick=()=>set(percent+25);reset.onclick=()=>set(100);
}
let queueStalled=false;
async function runSpice(project){
 if(queueStalled)throw Error('模擬器先前逾時，請重新整理頁面。');
 const {deck,signals}=spiceProject(project,{allSignals:true});
 const {runDeck}=await import('../cmos/spice-session.mjs');
 let timer;
 try{
  const raw=await Promise.race([runDeck(deck),new Promise((_,reject)=>timer=setTimeout(()=>{
   queueStalled=true;
   reject(Error('模擬逾時。專案仍保留，請重新整理後再試。'));
  },20000))]);
  return waveData(raw,signals);
 }finally{clearTimeout(timer);}
}
function paintWave(){
 const pass=new Set(p.nodes.filter(n=>['INPUT','OUTPUT'].includes(n.type)).map(n=>n.id));
 for(const id of p.probes??[])pass.add(id);
 if(selectedNet)pass.add(selectedNet);
 if(mainFigure==='transistor'&&inspectPart)pass.add(inspectPart);
 const data={...liveWave,rows:liveWave.rows.filter(row=>pass.has(row.id))};
 const alreadyOpen=$('wave-result').querySelector('details')?.open??false;
  const chart=plot(data,selectedNet), times=p.pulse==='pulse'&&p.stimulus?[2,4.5,6.5]:[2,5], samples=times.map(t=>data.x.findIndex(v=>v>=t));
  if(samples.some(i=>i<0))throw Error('未取得完整的切換前後讀值。');
  const settings=runSetup;
  const brief=settings?'<div class="wave-run-meta" aria-label="本次模擬條件"><strong>本次條件</strong> '+x(settings.inputs)+' · 每個輸出 '+x(String(settings.load))+' fF<br>'+x(settings.switching)+'</div>':'';
  $('wave-result').innerHTML=brief+'<div class="scroll plot">'+chart+'</div><details class="steps"><summary>讀值與匯出</summary>'+
    '<div class="scroll"><table><caption>切換前後讀值</caption><thead><tr><th>訊號</th>'+times.map(t=>'<th>'+t+' ns</th>').join('')+'</tr></thead><tbody>'+
      data.rows.map(r=>'<tr><td>'+x(r.name)+'</td>'+samples.map(j=>'<td>'+r.values[j].toFixed(3)+' V</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
    '<div class="bar"><button id="wave-csv">下載波形 CSV</button><button id="wave-svg">下載波形 SVG</button></div></details>';
  $('wave-result').querySelector('details').open=alreadyOpen;
  mountWaveMeasure($('wave-result'),data,waveMeasure);
  $('wave-csv').onclick=()=>download('circuit-waveforms.csv',waveCsv(data),'text/csv');
  $('wave-svg').onclick=()=>download('circuit-waveforms.svg',$('wave-result').querySelector('.plot svg').outerHTML,'image/svg+xml');
}
async function simulateCurrent(){
 if($('go-run').disabled)return;
 const id=revision, source=structuredClone(p);
 $('go-run').disabled=true;
 try{
  validate(source,true);
  liveWave=null;runSetup=null;renderSignal();
  $('wave-result').textContent='正在計算波形…';
  const data=await runSpice(source);
  if(id!==revision)return;
  const inputs=source.nodes.filter(n=>n.type==='INPUT'), stim=inputs.find(n=>n.id===source.stimulus);
  const bit=stim?source.bits[stim.id]:null;
  runSetup={load:source.load,inputs:inputs.map(n=>n.name+'='+source.bits[n.id]).join('、'),
   switching:stim?stim.name+' 在 3 ns 開始 '+bit+'→'+(1-bit)+(source.pulse==='pulse'?'，約 5 ns 回復':'，維持至模擬結束'):'沒有切換端，輸入保持初值'};
  waveMeasure.t=null;liveWave=data;paintWave();renderSignal();
  notify('模擬完成：'+data.x.length+' 個時間取樣。');
 }catch(e){if(id===revision){$('wave-result').replaceChildren();notify(e.message,true);}}
 finally{$('go-run').disabled=false;}
}
function clearReplay(){
 activeReplay=null;
 $('test-result').replaceChildren();
 $('trace-drawer').hidden=true;
 $('trace-drawer').open=false;
 $('trace-empty').hidden=false;$('trace-note').hidden=$('trace-schematic').hidden=$('trace-zoom').hidden=true;
 $('trace-schematic').replaceChildren();
}
function showReplay(value){
 const tr=activeReplay;if(!tr)return;
 traceStep=tr.step(value);
 const f=tr.frames[traceStep],run=f.run;
 $('trace-index').textContent=(traceStep+1)+'／'+tr.frames.length;
 $('trace-prev').disabled=traceStep<=0;
 $('trace-next').disabled=traceStep>=tr.frames.length-1;
 $('trace-back').disabled=tr.back<1;
 $('trace-compare').disabled=tr.back<1;
 $('trace-source').hidden=!tr.sourceJSON;
 $('trace-share').hidden=!tr.isOriginal;
 $('trace-source-link').hidden=true;
 const outs=tr.result.outs.map(o=>{const id=tr.result.ref.get(o.id);return o.name+' '+run.good.get(id)+'／'+run.faulty.get(id);}).join('、');
 $('trace-note').textContent='輸入 '+run.vector.join('')+'；正常／故障：'+outs+'。'+f.detail;
 $('trace-empty').hidden=true;$('trace-note').hidden=$('trace-schematic').hidden=$('trace-zoom').hidden=false;
 $('trace-schematic').innerHTML=tr.graphic(traceStep);
}
for(const [id,value] of [['trace-prev',()=>traceStep-1],['trace-next',()=>traceStep+1],['trace-start',()=>0],['trace-back',()=>activeReplay.back],['trace-final',()=>activeReplay.frames.length-1]]){
 $(id).onclick=()=>showReplay(value());
}
$('trace-zoom').onclick=()=>{
 if(!activeReplay)return;
 $('trace-dialog-note').textContent=$('trace-note').textContent;
 $('trace-dialog-figure').innerHTML=activeReplay.graphic(traceStep);
 $('trace-dialog').showModal();
};
$('trace-dialog-close').onclick=()=>$('trace-dialog').close();
$('trace-svg').onclick=()=>{if(activeReplay)download('mux-atpg-'+(traceStep+1)+'.svg',activeReplay.graphic(traceStep),'image/svg+xml');};
$('trace-compare').onclick=()=>{const g=activeReplay?.compare();if(g)download('mux-atpg-first-backtrack.svg',g,'image/svg+xml');};
$('trace-source').onclick=()=>{if(activeReplay?.sourceJSON)download('test-mux-branch-sa0.json',activeReplay.sourceJSON,'application/json');};
$('trace-share').onclick=async()=>{
 if(!activeReplay?.isOriginal)return;
 const a=$('trace-source-link');a.href=atpgURL(traceStep);
 try{await navigator.clipboard.writeText(a.href);notify('已複製原教材範例的目前步驟連結。');}
 catch{a.hidden=false;a.focus();notify('請使用下方連結複製目前步驟。');}
};
function runReplay(step,show){
 const reason=atpgLimitReason(p);if(reason)throw Error(reason);
 clearReplay();

 const [site,pin]=$('site').value.split(':');
 if(!site)throw Error('尚無可選擇的故障位置。');
 const val=Number($('fault').value),tr=replay(p,site,val,pin===undefined?null:Number(pin)),r=tr.result,last=r.frames.at(-1),found=last?.kind==='found';
 const result=found?last.run:r.current;
 const names=r.ins.map(n=>x(n.name)).join('、');
 $('test-result').innerHTML='<p><strong>'+(found?'找到可偵測向量：'+result.vector.join(''):'此故障沒有可偵測向量')+'</strong>（輸入順序：'+names+'）</p>'+
   (found?'<div class="scroll"><table><caption>用找到的向量重跑故障模擬</caption><thead><tr><th>輸出</th><th>正常值</th><th>故障值</th></tr></thead><tbody>'+
    r.outs.map(o=>'<tr><td>'+x(o.name)+'</td><td>'+result.good.get(r.ref.get(o.id))+'</td><td>'+result.faulty.get(r.ref.get(o.id))+'</td></tr>').join('')+'</tbody></table></div>':'');
 activeReplay=tr;
 $('trace-drawer').hidden=false;$('trace-drawer').open=show===true;
 showReplay(step??0);
 if(mainFigure!=='test'&&otherFigure!=='test'){mainFigure='test';syncToolPanels();}
 notify('ATPG 已用目前接線計算。');
}
$('test-run').onclick=()=>attempt(()=>runReplay(0,true));
$('spice').onclick=()=>attempt(()=>download('circuit.sp',spiceProject(p,{allSignals:true}).deck,'text/plain'));
$('edges').onclick=()=>attempt(()=>download('nets.json',JSON.stringify(hyperedges(p),null,2),'application/json'));
const topics=[
 ['CMOS 固定實驗',['A4 效能估算','../cmos/?experiment=coupling'],['A5 組合電路','../cmos/?experiment=pseudo'],['A6 暫存器時序','../cmos/?experiment=dff'],['Power Gate','../cmos/?experiment=power-gate'],['6T SRAM','../cmos/?experiment=sram'],['8T SRAM','../cmos/?experiment=sram-8t'],['SRAM 感測放大器','../cmos/?experiment=sram-sense']],
 ['VLSI 設計自動化','vlsi-design',['台科講義：網路的三種表示','hypergraph&preset=lecture'],['資源受限排程','u2'],['從 C 開始比較','u2&units=1&op=C'],['綁定與控制時序','binding-control'],['共同子式','kernels']],
 ['VLSI 測試','vlsi-test',['時間框架與延遲','timing-test'],['LFSR／MISR','bist'],['March 記憶體測試','memory'],['綜合測試報告','test-summary']],
 ['數位積體電路','digital-ic',['組合電路','u4'],['實體設計報告','u6'],['加減器與壓縮器','u7'],['陣列乘法器','b5']]
];
$('legacy').innerHTML=topics.map(([title,course,...links])=>'<details class="course-legacy-group" name="course-legacy-section"><summary>'+x(title)+'</summary><ul>'+
 (typeof course==='string'?links:[course,...links]).map(([label,path])=>'<li><a href="'+x(typeof course==='string'?'../workspace/?course='+course+'&lab='+path:path)+'">'+x(label)+'</a></li>').join('')+'</ul></details>').join('');
$('lesson-guide').hidden=!entry.lesson||entry.lessonKind===b5Lesson||!!entry.u7Kind;
if(entry.lessonKind==='atpg'){
 $('lesson-heading').textContent='跟著課文：MUX 分支故障';
 $('lesson-guide').querySelector('a').href='/principle-explorer-pages/vlsi-test/d-algebra-podem/#backtracking';
 $('lesson-guide').querySelector('p').textContent='教材範例先測 A→U 分支固定為 0。可直接看原步驟，也可調整接線或故障後再重新測。';
 $('lesson-guide').querySelector('details').hidden=true;
}
if(entry.lessonKind==='cmos-inverter'){
 $('lesson-heading').textContent='CMOS 反相器：工作台範例';
 const back=$('lesson-guide').querySelector('a');back.href='../cmos/';back.textContent='原 CMOS 實驗';
 $('lesson-guide').querySelector('details').hidden=true;
}
if(entry.lessonKind===u5FramesLesson){
 $('lesson-heading').textContent='跟著課文：兩拍時間框架';
 const guide=$('lesson-guide'),back=guide.querySelector('a');
 back.href='../workspace/?course=vlsi-test&lab=timing-test&mode=frames';back.textContent='原時間框架案例';
 guide.querySelector('p').textContent='先令 B₀＝0、B₁＝1。D 固定故障為 0，第一拍末寫入 Q，第二拍 Y 才能看到差異。可改接線再執行。';
 guide.querySelector('details').hidden=true;
}
if(entry.lessonKind===u5DelayLesson){
 $('lesson-heading').textContent='跟著課文：兩向量延遲';
 const guide=$('lesson-guide'),back=guide.querySelector('a');
 back.href='../workspace/?course=vlsi-test&lab=timing-test&mode=delay';back.textContent='原兩向量延遲案例';
 guide.querySelector('p').textContent='預設 A 在 1 ns 上升；A 路上多 3 ns，AND 用 1 ns。先用 3 ns 取樣，再試 B 晚到。可改接線後重跑。';
 guide.querySelector('details').hidden=true;
}
$('lesson-reset').onclick=()=>attempt(()=>{selected=null;replace(entry.lessonKind==='atpg'?atpgProject():entry.lessonKind==='cmos-inverter'?preset('inverter'):entry.lessonKind===u5FramesLesson?framesFixture():entry.lessonKind===u5DelayLesson?delayFixture():lessonProject(),'已回到課文的原始接線，可復原。');if(entry.lessonKind===u5FramesLesson)scan.resetFrames();if(entry.lessonKind===u5DelayLesson)scan.resetDelay();if(entry.lessonKind==='atpg'){$('site').value='n5:1';$('fault').value='0';runReplay(0,true);}});
render();
syncToolPanels();
if(entry.lessonKind==='cmos-inverter')activateFigure(new URLSearchParams(location.search).get('view')==='layout'?'layout':'transistor');
if(new URLSearchParams(location.search).get('analysis')==='dc'){showWave(true);dcSweep.open(new URLSearchParams(location.search).get('dcStep'));}
if(entry.tool!=='edit')document.querySelector('[data-tool="'+entry.tool+'"]').click();
{const a6Query=new URLSearchParams(location.search);if(a6Query.get('analysis')==='a6-dff'){showWave(true);a6DFF.open(a6Query);}}
if(new URLSearchParams(location.search).get('analysis')==='a4-coupling'){showWave(true);a4RC.open();}
if(entry.lessonKind==='atpg')attempt(()=>runReplay(entry.step,true));
{const tgQuery=new URLSearchParams(location.search);if(tgQuery.get('analysis')==='tg-p16'){showWave(true);tgP16.open(tgQuery);}}
{const q=new URLSearchParams(location.search);if(q.get('analysis')==='mux49'){showWave(true);mux49.open(q);}}
$('go-run').onclick=()=>{
 returnToProjectWave();
 const loadField=$('load-ff');
 if(!loadField.checkValidity()){exitDiagramFocus();analysisTool=null;$('wave-settings').open=true;showWave(true);loadField.reportValidity();return;}
 if(Number(loadField.value)!==p.load)loadField.onchange();
 $('project-tools').open=false;
 analysisTool=null;
 exitDiagramFocus();
 if(!['schematic','transistor'].includes(mainFigure))mainFigure='schematic';
 if(otherFigure)otherFigure=null;
 syncToolPanels();
 if(!waveOpen||editingOpen)showWave(true);else syncToolPanels();
 simulateCurrent();
};
document.addEventListener('keydown',e=>{
 if(e.isComposing||e.repeat||e.altKey||e.shiftKey||!(e.ctrlKey||e.metaKey)||e.key!=='Enter'||$('trace-dialog').open)return;
 e.preventDefault();$('go-run').click();
});
notify(entry.lesson?'已開啟課文範例。此頁改動不會覆蓋你的電路專案；需要保留請下載 JSON。':'專案會留在本瀏覽器；跨裝置使用請下載 JSON。');
