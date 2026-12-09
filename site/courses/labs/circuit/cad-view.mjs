import {frame as lessonFrame,update as updateLesson} from './placement-lesson.mjs';
import {placementURL} from './placement-entry.mjs';
import {replayRouting} from './routing-replay.mjs';
import {gridReport,mountFlowLesson} from './report-panel.mjs';
import {mountRoutingLesson} from './routing-panel.mjs';
import {replayPlacement} from './placement-replay.mjs?v=u7-4bit-1';
import {cols,rows,key,point,runCAD,makeCAD} from './cad.mjs?v=u7-4bit-1';
import {escape as x} from '../../../vlsi-test/circuit-editor/schematic.mjs';
const W=630,H=396,left=40,top=45,dx=61,dy=58;
const position=k=>{const p=point(k);return [left+p.x*dx,top+p.y*dy]};
const colors=['#166c61','#634297','#91501e','#255e8f','#9b3064','#356c25'];
function line(a,b,stroke,style=''){
 const [ax,ay]=position(a),[bx,by]=position(b);
 return '<line x1="'+ax+'" y1="'+ay+'" x2="'+bx+'" y2="'+by+'" stroke="'+stroke+'" '+style+'/>';
}
export function cadFigure(report,mode,focus,stepFrame){
 const showRoute=mode==='route', cells=stepFrame?.cells??(mode==='initial'?report.initial:report.placed);
 const gaps=new Set(report.blocked), isWall=Array.from({length:rows},(_,y)=>gaps.has(key(5,y))).filter(Boolean).length;
 const gapY=isWall===rows-1?Array.from({length:rows},(_,y)=>y).find(y=>!gaps.has(key(5,y))):null;
 let svg='<defs><pattern id="cad-block-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#67505b"/><path d="M0 0V8" stroke="#a58491" stroke-width="3"/></pattern></defs>';
 if(gapY!==null){
  const [a,b]=position(key(5,gapY));
  svg+='<rect data-cad-gap="'+gapY+'" x="'+(a-26)+'" y="'+(b-23)+'" width="52" height="46" rx="6" fill="#fff0b8" stroke="#976000" stroke-width="2.5" stroke-dasharray="5 3"><title>唯一通道</title></rect>';
 }
 for(let y=0;y<rows;y++)for(let col=0;col<cols;col++){
  const k=key(col,y), [a,b]=position(k);
  if(col+1<cols)svg+=line(k,key(col+1,y),'#bdcec9','stroke-width="1"');
  if(y+1<rows)svg+=line(k,key(col,y+1),'#bdcec9','stroke-width="1"');
  if(gaps.has(k))svg+='<rect x="'+(a-25)+'" y="'+(b-26)+'" width="50" height="52" fill="url(#cad-block-hatch)" stroke="#5c4650" rx="4"><title>阻擋格</title></rect>';
 }
 if(showRoute)for(const [i,n] of report.routes.entries()){
  if(focus&&focus!==n.id)continue;
  const parts=new Set();
  for(const {path} of n.branches)for(let j=1;j<path.length;j++){
   const [a,b]=[path[j-1],path[j]].sort((u,w)=>u-w),seg=a+'-'+b;
   if(parts.has(seg))continue;
   parts.add(seg);svg+=line(a,b,colors[i%colors.length],'stroke-width="5" stroke-linecap="round" opacity=".92"');
  }
 }
 if(showRoute)for(const o of report.overflow){
  const [a,b]=o.id.split('-').map(Number);
  svg+=line(a,b,'#a1212b','stroke-width="2.5" stroke-dasharray="5 4"');
 }
 const duplicates=new Map();
 for(const c of cells){
  const k=key(c.x,c.y), [a,b]=position(k), prior=duplicates.get(k)??0;
  duplicates.set(k,prior+1);
  const size=c.name.length>7?12:15, y=b+prior*20;
  svg+='<g><title>'+x(c.name+' · '+c.id+' · '+(c.fixed?'固定端點':c.type))+'</title><rect x="'+(a-27)+'" y="'+(y-13)+'" width="54" height="26" rx="5" fill="'+(c.fixed?'#e1ebf5':'#d7eee4')+'" stroke="'+(stepFrame?.move?.id===c.id?'#a45412':'#255e55')+'" stroke-width="'+(stepFrame?.move?.id===c.id?3:1)+'"/>'+
   '<text x="'+a+'" y="'+(y+4)+'" font-size="'+size+'" text-anchor="middle" fill="#173831">'+x(c.name.length>8?c.name.slice(0,7)+'…':c.name)+'</text></g>';
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+W+' '+H+'" width="'+W+'" height="'+H+'" role="img" aria-label="擺放與繞線格點圖" font-family="system-ui,sans-serif">'+svg+'</svg>';
}
const labelMode={initial:'初始擺放',placed:'合法化後',route:'繞線結果',steps:'合法化步進','route-steps':'繞線步進'};
export function cadStatus(model,mode,step,obstacle,focus=''){
 const scenario=obstacle==='gap'?'只留一條通道':obstacle==='wall'?'左右阻斷':'無障礙';
 const legends=obstacle==='gap'?['阻擋格','唯一通道']:obstacle==='wall'?['阻擋格']:[];
 const routing=mode==='route'||mode==='route-steps';
 const scope=focus&&mode==='route'?model.routes.find(n=>n.id===focus):null;
 const relevant=scope?scope.branches:model.routes.flatMap(n=>n.branches);
 const n=relevant.filter(b=>!b.routed).length;
 const drawn=(scope?.wirelength??model.wirelength)>0;
 const pending=mode==='route-steps'&&step===0;
 if(routing&&drawn)legends.push('已繞路徑');
 const message=pending?'尚未繞線。點「下一條」開始。':!routing?'只看元件位置，尚未顯示路徑。':n>0?'有 '+n+' 個接收腳未接通。':!drawn?'沒有跨格路徑。':'所顯示的接收腳都已接通。';
 return {scenario,legends,message,warning:routing&&!pending&&n>0};
}
export function mountCAD({getProject,download,entryStep=null,routingStart=null,flowStart=null,onExitCase=()=>{}}){
 const $=id=>document.getElementById(id);
 let result=null,mode='route',focus='',overrides={},trace=[],step=0,routeFrames=[],routeIndex=0;
 let lesson={step:entryStep??0};
 const showFlow=mountFlowLesson($('cad-flow-lesson'),{entry:flowStart,download});
 let source=flowStart?'flow':routingStart?'routing':entryStep===null?'project':'lesson';
 const caseTitles={flow:'講義案例｜U8 實體報告',routing:'講義案例｜U7 繞線容量',lesson:'講義案例｜U6 元件合法化'};
 const showRouting=mountRoutingLesson($('cad-routing-lesson'),{entry:routingStart,download});
 const box=$('cad-lesson');
 box.insertAdjacentHTML('beforeend',`<div class="bar" aria-label="U6 合法化步進">
  <button type="button" id="cad-lesson-prev">上一步</button><span id="cad-lesson-step" role="status"></span><button type="button" id="cad-lesson-next">下一步</button>
  <button type="button" id="cad-lesson-first">重疊原圖</button><button type="button" id="cad-lesson-last">合法化完成</button></div>
  <p id="cad-lesson-note" aria-live="polite"></p><div id="cad-lesson-figure" class="scroll"></div><p id="cad-lesson-reads"></p>
  <div class="bar"><button type="button" id="cad-lesson-svg">當步 SVG</button><button type="button" id="cad-lesson-compare">前後對照 SVG</button><a id="cad-lesson-link">目前步驟連結</a><button type="button" id="cad-lesson-copy">複製連結</button></div><p id="cad-lesson-status" role="status"></p>`);
 function showLesson(){
  const f=lessonFrame(lesson), controls=f.controls[0];
  $('cad-lesson-step').textContent=controls.indicator;
  for(const [key,i] of [['prev',0],['next',1]])$('cad-lesson-'+key).disabled=controls.options[i].disabled;
  $('cad-lesson-note').textContent=f.note;
  $('cad-lesson-figure').innerHTML=f.views[0].graphic;
  $('cad-lesson-reads').textContent=f.readings.map(({label,value})=>label+'：'+value).join(' · ');
  $('cad-lesson-link').href=placementURL(lesson.step);
  $('cad-lesson-status').textContent='';
 }
 for(const [name,k,v] of [['prev','step',-1],['next','step',1],['first','jump',0],['last','jump',4]]){
  $('cad-lesson-'+name).onclick=()=>{lesson=updateLesson(lesson,k,v);showLesson();};
 }
 for(const [name,i] of [['svg',0],['compare',1]])$('cad-lesson-'+name).onclick=()=>{
  const e=lessonFrame(lesson).exports[i];download(e.name,e.content(),'image/svg+xml');
 };
 $('cad-lesson-copy').onclick=async()=>{
  const a=$('cad-lesson-link');
  try{await navigator.clipboard.writeText(a.href);$('cad-lesson-status').textContent='已複製目前步驟連結。';}
  catch{a.focus();$('cad-lesson-status').textContent='請從這個連結複製網址。';}
 };
 function open(){
  $('cad-case-header').hidden=source==='project';
  $('cad-case-title').textContent=caseTitles[source]??'';
  $('cad-project').hidden=source!=='project';
  $('cad-routing-lesson').hidden=source!=='routing';
  box.hidden=source!=='lesson';
  $('cad-flow-lesson').hidden=source!=='flow';
  if(source==='flow')showFlow();
  else if(source==='lesson')showLesson();
  else if(source==='routing')showRouting();
  else compute();
 }
 function useProject(){
  if(source==='project')return;
  source='project';onExitCase();open();
 }
 $('cad-case-exit').onclick=()=>{useProject();$('cad-obstacle').focus();};
 const notify=(s)=>{$('cad-status').textContent=s;};
 const cellOptions=()=>{const prev=$('cad-cell').value;const nodes=makeCAD(getProject()).cells.filter(c=>!c.fixed);
  $('cad-cell').innerHTML=nodes.map(n=>'<option value="'+x(n.id)+'">'+x(n.name)+'</option>').join('');
  if(nodes.some(n=>n.id===prev))$('cad-cell').value=prev;
  coord();
 };
 function coord(){
  const id=$('cad-cell').value,node=makeCAD(getProject()).cells.find(n=>n.id===id);
  $('cad-x').disabled=$('cad-y').disabled=$('cad-move').disabled=!node;
  if(node){const k=overrides[id]??node;$('cad-x').value=k.x;$('cad-y').value=k.y;}
 }
 function report(){
  if(!result)return;
  const reportOnly=mode==='report';
  for(const id of ['cad-figure','cad-result-label','cad-net-details','cad-visual-status'])$(id).hidden=reportOnly;
  $('cad-net').disabled=reportOnly;
  $('cad-summary').hidden=!reportOnly;
  if(reportOnly)$('cad-summary').innerHTML=gridReport(result);
  const f=mode==='steps'?trace[step]:null,rf=mode==='route-steps'?routeFrames[routeIndex]:null;
  $('cad-step-controls').hidden=!f;
  $('cad-route-controls').hidden=!rf;
  $('cad-move-note').hidden=!f&&!rf;
  if(rf){
   const n=rf.routes.at(-1), name=n&&rf.placed.find(c=>c.id===n.driver.component).name;
   $('cad-route-step').textContent=routeIndex+'／'+(routeFrames.length-1);
   $('cad-route-prev').disabled=$('cad-route-first').disabled=routeIndex===0;
   $('cad-route-next').disabled=$('cad-route-last').disabled=routeIndex===routeFrames.length-1;
   $('cad-move-note').textContent=n?name+'：本訊號走 '+n.wirelength+' 段，未連通 '+n.branches.filter(b=>!b.routed).length+' 腳。':'起點：尚未替訊號找路。';
  }
  if(f){
   const move=f.move;
   $('cad-step').textContent=step+'／'+(trace.length-1);
   $('cad-prev').disabled=$('cad-first').disabled=step===0;
   $('cad-next').disabled=$('cad-last').disabled=step===trace.length-1;
   const name=move&&f.cells.find(c=>c.id===move.id).name;
   $('cad-move-note').textContent=!move?'起點：尚未移動元件。':move.distance?
    name+' 從 ('+move.from.x+', '+move.from.y+') 移到 ('+move.to.x+', '+move.to.y+')。':name+' 的原格可用，留在原地。';
  }
  const status=cadStatus(rf??result,mode,routeIndex,$('cad-obstacle').value,focus);
  $('cad-visual-status').classList.toggle('has-disconnect',status.warning);
  $('cad-visual-title').textContent=labelMode[mode]+'｜'+status.scenario;
  $('cad-visual-message').textContent=status.message;
  $('cad-legend').innerHTML=status.legends.map(k=>'<li data-legend="'+({'阻擋格':'block','唯一通道':'gap','已繞路徑':'route'}[k])+'">'+k+'</li>').join('');
  $('cad-figure').innerHTML=cadFigure(rf??result,rf?'route':mode,rf?'':focus,f);
  const m=f??(mode==='initial'?result.before:result.after);
  $('cad-result-label').textContent=(f?'第 '+step+' 步':rf?'已處理 '+routeIndex+' 條訊號':labelMode[mode])+'：重疊 '+m.overlap+'、佔障礙 '+m.forbidden+'、估算線長（HPWL）'+m.hpwl+' 格。'+
   (f?' 累積位移 '+f.displacement+' 格。':'')+((rf||mode==='route')?'累計路徑 '+(rf??result).wirelength+' 段；未通 '+(rf??result).unrouted+' 腳；超容量 '+(rf??result).overflow.length+' 段。':'');
  const cells=new Map(result.placed.map(n=>[n.id,n.name]));
  $('cad-net-rows').innerHTML=(rf??result).routes.filter(n=>rf||!focus||n.id===focus).map(n=>'<tr><td>'+x(cells.get(n.driver.component))+'</td><td>'+x(n.branches.map(b=>cells.get(b.sink.component)+'／'+b.sink.label+(b.routed?'':'（未通）')).join('、'))+'</td><td>'+n.wirelength+'</td></tr>').join('');
 }
 function compute(){
  try{
   const blocked=new Set();const lev=$('cad-obstacle').value;
   for(let y=0;y<rows;y++)if(lev==='wall'||lev==='gap'&&y!==3)blocked.add(key(5,y));
   result=runCAD(getProject(),{capacity:Number($('cad-capacity').value),blocked,overrides});
   trace=replayPlacement(result);step=Math.min(step,trace.length-1);
   routeFrames=replayRouting(result);routeIndex=Math.min(routeIndex,routeFrames.length-1);
   $('cad-report').hidden=false;
   $('cad-net').innerHTML='<option value="">所有訊號</option>'+result.routes.map(n=>'<option value="'+x(n.id)+'">'+x(result.placed.find(c=>c.id===n.driver.component).name)+'</option>').join('');
   $('cad-net').value=focus;$('cad-view').value=mode;cellOptions();report();notify('');
  }catch(e){
  result=null;$('cad-report').hidden=true;notify(e.message);
  $('cad-visual-status').hidden=false;$('cad-visual-status').classList.add('has-disconnect');
  $('cad-visual-title').textContent='目前無法產生繞線圖';$('cad-visual-message').textContent=e.message;$('cad-legend').replaceChildren();
  $('cad-move-note').hidden=true;$('cad-figure').hidden=false;$('cad-figure').replaceChildren();$('cad-summary').hidden=true;$('cad-result-label').hidden=true;
 }
 }
 $('cad-capacity').onchange=$('cad-obstacle').onchange=()=>compute();
 $('cad-view').onchange=e=>{mode=e.target.value;if(mode==='steps')step=0;if(mode==='route-steps')routeIndex=0;report();};
 for(const [id,go] of [['prev',()=>step-1],['next',()=>step+1],['first',()=>0],['last',()=>trace.length-1]]){
  $('cad-'+id).onclick=()=>{step=Math.max(0,Math.min(trace.length-1,go()));report();};
 }
 for(const [id,go] of [['prev',()=>routeIndex-1],['next',()=>routeIndex+1],['first',()=>0],['last',()=>routeFrames.length-1]]){
  $('cad-route-'+id).onclick=()=>{routeIndex=Math.max(0,Math.min(routeFrames.length-1,go()));report();};
 }
 $('cad-net').onchange=e=>{focus=e.target.value;mode='route';$('cad-view').value=mode;report();};
 $('cad-cell').onchange=coord;
 $('cad-move').onclick=()=>{
  if(!$('cad-cell').value)return;
  if(!$('cad-x').reportValidity()||!$('cad-y').reportValidity())return;
  overrides[$('cad-cell').value]={x:Number($('cad-x').value),y:Number($('cad-y').value)};
  if(mode!=='report')mode='steps';step=0;compute();
 };
 $('cad-reset').onclick=()=>{overrides={};if(mode!=='report')mode='route';compute();};
 $('cad-export').onclick=()=>{if(result)download('circuit-cad-report.json',JSON.stringify(result,null,2),'application/json');};
 return {open,useProject,inProject:()=>source==='project',invalidate(){result=null;trace=[];step=0;routeFrames=[];routeIndex=0;focus='';if(mode!=='report')mode='route';overrides={};$('cad-report').hidden=true;}};
}
