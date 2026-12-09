/* Four independent records. No persistence, analytics, or form fields transmitted. */
(()=>{'use strict';
const cards=[...document.querySelectorAll('.record')],scores=new Map(),tally=document.getElementById('tally'),reset=document.getElementById('clear-all');
function count(){const n=scores.size,s=[...scores.values()].reduce((a,b)=>a+b,0);tally.textContent=n?'已核對 '+n+' / '+cards.length+' 案，其中 '+s+' / '+2*n+' 個判斷與證據相符。改選後，那一案需重新核對。':'四案都尚未核對。可分開作答，這次開頁以外不保留紀錄。';reset.hidden=!n&&!cards.some(c=>[...c.querySelectorAll('select')].some(x=>x.value));}
function close(c){scores.delete(c.id);c.querySelector('.explain').classList.remove('shown');c.querySelector('.marks').replaceChildren();}
for(const c of cards){const f=c.querySelector('form'),xs=[...c.querySelectorAll('select')],key=c.querySelector('.explain'),marks=c.querySelector('.marks');c.classList.add('enhanced');
 f.addEventListener('change',()=>{close(c);count();});
 f.addEventListener('submit',e=>{e.preventDefault();const blank=xs.find(x=>x.value==='');if(blank){close(c);count();blank.focus();return;}const opts=xs.map(x=>x.selectedOptions[0]);let s=0;marks.replaceChildren(...opts.map((o,i)=>{const yes=o.dataset.match==='1';if(yes)s++;const p=document.createElement('p');p.textContent='判斷 '+(i+1)+'｜'+(yes?'有依據。':'再核對。')+o.dataset.why;return p;}));scores.set(c.id,s);key.classList.add('shown');count();key.focus();});
 c.querySelector('.again').addEventListener('click',e=>{e.preventDefault();f.reset();close(c);count();xs[0].focus();});}
reset.addEventListener('click',()=>{for(const c of cards){c.querySelector('form').reset();close(c);}count();cards[0].querySelector('select').focus();});
document.getElementById('record-board').hidden=false;count();
})();
