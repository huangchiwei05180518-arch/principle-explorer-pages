import {SPECS,EXIT,decode,intString,destinations} from '../../../number-theory/review-route.mjs';
import {createTabStore,createShowGate} from '../../../number-theory/tab-lifecycle.mjs';
import {invalidateCase} from './app.mjs';
const main=document.getElementById('main'),sec=id=>document.getElementById(id);
let storage=null;try{storage=sessionStorage}catch{}
const note=()=>{const hint=document.getElementById('tab-draft-note');if(!hint)return;hint.hidden=false;hint.textContent=store.available()?'同分頁回讀會暫留選項與整數；另開分頁不保證保留。理由筆記與核對紀錄不儲存。':'此瀏覽器不允許暫存；離開本頁時無法保證保留作答。'};
const store=createTabStore(storage,note);
function save(s){const row={};for(const f of s.querySelectorAll('input[data-field]')){const v=intString(f.value);if(v)row[f.dataset.field]=v}const m=s.querySelector('input[type=radio]:checked');if(m)row.method=m.value;store.set(s.id,row)}
function apply(snapshot,wasCached){
 for(const id of Object.keys(SPECS)){const s=sec(id),row=snapshot[id]||{};if(wasCached){invalidateCase(id);s.querySelector('textarea').value=''}
  for(const f of s.querySelectorAll('input[data-field]'))f.value=row[f.dataset.field]??'';
  for(const r of s.querySelectorAll('input[type=radio]'))r.checked=r.value===row.method;
 }
}
function acceptReturn(snapshot){const u=new URL(location.href),tok=u.searchParams.get('resumeCase'),d=decode(tok);if(!d||u.pathname!==EXIT||u.hash!=='#'+d.anchor)return;
 const s=sec(d.id),row=snapshot?.[d.id];if(row&&s.querySelector('input[type=radio]:checked')&&[...s.querySelectorAll('input[data-field]')].every(f=>intString(f.value)))s.querySelector('button.check').click();
 u.searchParams.delete('resumeCase');history.replaceState(history.state,'',u.pathname+u.search+u.hash);
 const focus=d.field==='method'?(s.querySelector('input:checked')||s.querySelector('input[type=radio]')):document.getElementById(d.anchor);
 if(focus){focus.scrollIntoView({block:'center'});focus.focus({preventScroll:true})}
}
if(main&&location.pathname===EXIT){
 for(const id of Object.keys(SPECS))sec(id).querySelector('input[type=radio]').id=id+'-choice';
 note();
 main.addEventListener('input',e=>{if(e.target.matches('input[data-field]'))save(e.target.closest('.rd-case'))});
 main.addEventListener('change',e=>{if(e.target.matches('input[type=radio]'))save(e.target.closest('.rd-case'))});
 main.addEventListener('click',e=>{const reset=e.target.closest('button.reset');if(reset){store.set(reset.closest('.rd-case').id,{});return}
  const a=e.target.closest('.feedback a[data-review-key]');if(!a)return;const s=a.closest('.rd-case'),k=s.id+'.'+a.dataset.reviewKey,d=decode(k);if(!d)return;
  const target=new URL(a.href),v=destinations(k);if(target.origin!==location.origin||target.pathname!==d.path||target.searchParams.get('returnCase')!==k||target.hash!=='#'+d.section)return;
  if(!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey&&e.button===0){save(s);history.replaceState(history.state,'',v.back)}
 });
 const show=createShowGate({frame:fn=>requestAnimationFrame(fn),read:store.read,apply,finish:acceptReturn});
 window.addEventListener('pageshow',e=>show(e.persisted));if(document.readyState==='complete')show(false);
}
