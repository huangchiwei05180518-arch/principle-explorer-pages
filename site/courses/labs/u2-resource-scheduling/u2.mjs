import {comparison,diagram,opIds,schedule} from './model.mjs';

const $=id=>document.getElementById(id);
const board=$('diagram');
const unitButtons=[...document.querySelectorAll('[data-units]')];
const params=new URLSearchParams(location.search);
let units=params.get('units')==='2'?2:1;
let selected=opIds.includes(params.get('op'))?params.get('op'):'A';

function render(refocus=false){
  const cycles=schedule(units);
  const current=cycles.flat().find(op=>op.id===selected);
  const simultaneous=cycles[current.cycle-1].filter(op=>op.id!==selected);
  const summary=selected==='C'?
    `A、B 已完成。ADD ${current.unit} 讀取 RA、RB，拍末寫入 RC。`:
    simultaneous.length?
      `${selected} 用 ADD ${current.unit}，${simultaneous[0].id} 同拍用 ADD ${simultaneous[0].unit}。C 等兩者完成。`:
      units===1&&selected==='A'?'A 先用唯一的加法器，B 已就緒，等到下一拍。':
        'B 用 ADD 1，拍末寫入 RB。下一拍 C 才能讀取 RA、RB。';
  board.innerHTML=diagram(units,selected,{interactive:true});
  $('cycle').textContent=`${current.cycle}／${cycles.length} 拍`;
  $('note').textContent=summary;
  $('previous').disabled=current.cycle===1;
  $('next').disabled=current.cycle===cycles.length;
  for(const button of unitButtons) button.setAttribute('aria-pressed',Number(button.dataset.units)===units);
  if(refocus) board.querySelector(`[data-op="${selected}"]`).focus({preventScroll:true});
  const url=new URL(location.href);
  url.searchParams.set('units',units);
  url.searchParams.set('op',selected);
  if(url.href!==location.href) history.replaceState(null,'',url);
}

function select(event){
  const target=event.target.closest('[data-op]');
  if(!target) return;
  selected=target.dataset.op;
  render(true);
}
board.addEventListener('click',select);
board.addEventListener('keydown',event=>{
  if(event.key==='Enter'||event.key===' '){
    event.preventDefault();
    select(event);
  }
});
for(const button of unitButtons) button.addEventListener('click',()=>{
  units=Number(button.dataset.units);
  render();
});
function move(delta){
  const cycles=schedule(units);
  const i=cycles.findIndex(cycle=>cycle.some(op=>op.id===selected));
  selected=cycles[i+delta][0].id;
  render();
  const pressed=delta<0?$('previous'):$('next');
  if(pressed.disabled) (delta<0?$('next'):$('previous')).focus();
}
$('previous').addEventListener('click',()=>move(-1));
$('next').addEventListener('click',()=>move(1));

function download(svg,name){
  const url=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
  const link=document.createElement('a');
  link.href=url;
  link.download=name;
  link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
$('export-current').addEventListener('click',()=>download(diagram(units,selected),`u2-${units}-adder-${selected}.svg`));
$('export-compare').addEventListener('click',()=>download(comparison(selected),`u2-adder-comparison-${selected}.svg`));
render();
