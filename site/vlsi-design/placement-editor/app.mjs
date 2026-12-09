import {pitch,left,top,placementFigure,placementComparison} from './placement-svg.mjs';
import {cols,rows,key,point,example,measure,legalSteps,routeSteps} from './model.mjs';

const $=id=>document.getElementById(id);
let {cells,blocked}=example(), selected='B', capacity=1;
let trace=null, step=0, message='', drag=null, suppressClick=false;
const current=()=>trace?.states[step]||{cells,routes:[],overflow:[],totalOverflow:0};
const reason=()=>message || trace?.notes[step] ||
  '選元件後點格子移動，或直接拖曳。先合法化，再觀察通道容量。';

const figureOptions=()=>({blocked,capacity,selected,mode:$('mode').value,routeActive:trace?.type==='route'});
const figure=(state,editable)=>placementFigure(state,figureOptions(),editable);
function render() {
  const state=current(),m=measure(state.cells,blocked);
  $('board').innerHTML=figure(state,true);
  $('cell').value=selected; $('cell').disabled=$('mode').value==='block';
  $('prev').disabled=!trace||step===0;
  $('next').disabled=!trace||step===trace.states.length-1;
  $('step').textContent=trace?`${trace.type==='legal'?'擺放':'繞線'} ${step}／${trace.states.length-1}`:'編輯中';
  $('note').textContent=reason();
  $('metrics').innerHTML=`<span>HPWL <b>${m.hpwl}</b></span><span>重疊 ${m.overlap} 對</span><span>占障礙 ${m.forbidden}</span><span>溢出 ${trace?.type==='route'?state.totalOverflow:'—'}</span>`+
    (state.unrouted?.length?`<span>未繞通 ${state.unrouted.length}</span>`:'');
  $('compare').disabled=!trace||step===0;
}
function adopt() {
  cells=structuredClone(current().cells); trace=null; step=0; message='';
}

function setTile(i,id=selected) {
  if(i<0||i>=cols*rows) return;
  adopt();
  if($('mode').value==='block') {
    if(cells.some(n=>n.fixed&&key(n.x,n.y)===i)) {message='固定 I/O 所在格不能設成障礙。'; render();return;}
    if(blocked.has(i)) blocked.delete(i); else blocked.add(i);
    message=blocked.has(i)?'已加入障礙。被覆蓋的元件需要重新合法化。':'已移除障礙。';
  } else {
    Object.assign(cells.find(n=>n.id===id),point(i)); selected=id;
    message=id+' 已移動。可用 HPWL 和重疊數比較這次擺放。';
  }
  render();
}
function tileAt(event) {
  const svg=$('board').querySelector('svg'), matrix=svg.getScreenCTM();
  if(!matrix) return -1;
  const p=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
  const x=Math.floor((p.x-left)/pitch),y=Math.floor((p.y-top)/pitch);
  return x>=0&&x<cols&&y>=0&&y<rows?key(x,y):-1;
}
function save(svg,name) {
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('cell').innerHTML=cells.filter(n=>!n.fixed).map(n=>'<option>'+n.id+'</option>').join('');
$('cell').onchange=()=>{selected=$('cell').value;render();};
$('mode').onchange=render;
$('capacity').onchange=()=>{adopt();capacity=Number($('capacity').value);message='已更新每條網格邊的通道容量。';render();};
$('board').addEventListener('click',e=>{
  if(suppressClick) {suppressClick=false;return;}
  const gate=e.target.closest('[data-cell]');
  if(gate&&$('mode').value==='move') {selected=gate.dataset.cell;render();return;}
  setTile(tileAt(e));
});
$('board').addEventListener('pointerdown',e=>{
  const gate=e.target.closest('[data-cell]');
  if(gate&&$('mode').value==='move'&&e.button===0) {
    drag={id:gate.dataset.cell,startX:e.clientX,startY:e.clientY};
    $('board').setPointerCapture(e.pointerId);
  }
});
$('board').addEventListener('pointerup',e=>{
  if(!drag) return;
  const {id,startX,startY}=drag;drag=null;
  suppressClick=true;setTimeout(()=>suppressClick=false,0);
  if(Math.abs(startX-e.clientX)+Math.abs(startY-e.clientY)>6) {
    setTile(tileAt(e),id);
  } else {selected=id;render();}
});
$('board').addEventListener('pointercancel',()=>drag=null);
$('board').tabIndex=0;
$('board').addEventListener('keydown',e=>{
  const direction={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
  if(!direction||$('mode').value!=='move') return;
  e.preventDefault();
  const {x,y}=current().cells.find(n=>n.id===selected),[dx,dy]=direction;
  if(x+dx>=0&&x+dx<cols&&y+dy>=0&&y+dy<rows) setTile(key(x+dx,y+dy));
});
$('reset').onclick=()=>{({cells,blocked}=example());trace=null;step=0;message='';selected='B';capacity=1;$('capacity').value=1;$('mode').value='move';render();};
$('legal').onclick=()=>{
  adopt();
  const moves=legalSteps(cells,blocked);
  if(!moves) {message='空格不足，移除部分障礙後再試。';render();return;}
  trace={type:'legal',states:[current(),...moves.map(m=>({...current(),cells:m.cells,move:m}))],
    notes:['原始擺放。逐個將元件放到最近的可用格，固定 I/O 保持原位。',
      ...moves.map(m=>`${m.id} ${m.dist?`移動 ${m.dist} 格以避開重疊或障礙`:'原位置可用，留在原地'}。`)]};
  render();
};
$('route').onclick=()=>{
  adopt();
  const m=measure(cells,blocked);
  if(m.overlap||m.forbidden) {message='目前仍有重疊或占用障礙格。請先走完合法化。';render();return;}
  const routes=routeSteps(cells,blocked,capacity);
  trace={type:'route',states:[current(),...routes.map(r=>({...r,cells}))],
    notes:['以既定擺放逐條繞線。每走一邊花 1，已滿容量的邊花 7。',
      ...routes.map(r=>`${r.a} → ${r.b}${r.routed?` 走了 ${r.length} 邊，累積溢出 ${r.totalOverflow}。`:' 找不到可通行路徑。'}`)]};
  render();
};
$('prev').onclick=()=>{step--;message='';render();};
$('next').onclick=()=>{step++;message='';render();};
$('single').onclick=()=>save(figure(current(),false),'placement-routing-step.svg');
$('compare').onclick=()=>{
  const legal=trace.type==='legal';
  const before=trace.states[0],after=current();
  save(placementComparison(before,after,{...figureOptions(),legal,step,finished:step===trace.states.length-1}),'placement-routing-comparison.svg');
};
render();
