import {items,initial,allowed,step} from './model.mjs';
import {diagram} from './figure.mjs';
const q=id=>document.getElementById(id);
let preset=new URLSearchParams(location.search).get('preset')==='full'?'full':'empty';
let s=initial(preset);
const svg=diagram();
q('graph').innerHTML=svg;
q('export').href=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
q('preset').value=preset;
const name=t=>t?t.id+'（'+t.value+'）':'';
function render(){
 q('queue').textContent=s.queue.length?name(s.queue[0]):'空';
 q('pending').textContent=s.pending?s.pending.op+'('+name(s.pending.item)+')':'無';
 q('next').textContent=items[s.next]?'下一筆：'+name(items[s.next]):'兩筆固定測試交易均已送出或提出送出要求。';
 for(const b of document.querySelectorAll('button[data-action]'))b.disabled=!allowed(s,b.dataset.action);
}
function reset(){s=initial(preset);q('events').replaceChildren();render();}
q('reset').onclick=reset;
q('preset').onchange=()=>{
 preset=q('preset').value;const u=new URL(location.href);if(preset==='full')u.searchParams.set('preset','full');else u.searchParams.delete('preset');history.replaceState(null,'',u);reset();
};
for(const button of document.querySelectorAll('button[data-action]'))button.onclick=()=>{
 const out=step(s,button.dataset.action);s=out.state;
 q('events').replaceChildren(...out.events.map(e=>{
  const li=document.createElement('li');
  const status={false:'立即回傳 false',true:'立即回傳 true',done:'完成',waiting:'等待'}[e.status];
  li.textContent=(e.automatic?'解除等待：':'')+e.op+'() · '+status+(e.item?' · '+name(e.item):'');return li;
 }));render();
};
render();
