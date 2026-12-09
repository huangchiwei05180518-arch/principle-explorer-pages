/* This diagnostic keeps only the currently submitted records in page memory. */
(()=>{'use strict';
const cards=Array.from(document.querySelectorAll('.record')),saved=new Map(),tally=document.getElementById('tally'),reread=document.getElementById('to-reread'),clear=document.getElementById('clear-all');
function summarize(){
 const review=[];let points=0;for(const c of cards){const items=saved.get(c.id);if(!items)continue;
  const links=c.querySelectorAll('.recover a');items.forEach((ok,j)=>{if(ok){points++;return;}const li=document.createElement('li'),a=document.createElement('a');a.href=links[j].getAttribute('href');a.textContent='第 '+(cards.indexOf(c)+1)+' 案，判斷 '+(j+1)+'：'+links[j].textContent;li.append(a);review.push(li);});
 }
 const n=saved.size;reread.replaceChildren(...review);reread.hidden=!review.length;
 tally.textContent=n?'已核對 '+n+' / '+cards.length+' 案，'+points+' / '+(2*n)+' 個判斷符合證據。'+(review.length?'下方只列這次答錯的步驟。':n===cards.length?'三案都已核對，沒有需要補讀的判斷。':'已核對的判斷不需補讀。'):'三案都尚未核對。可以從任一案開始。';
 clear.hidden=!n&&!cards.some(c=>[...c.querySelectorAll('select')].some(s=>s.value));
}
function discard(c){saved.delete(c.id);c.querySelector('.explain').classList.remove('shown');c.querySelector('.marks').replaceChildren();}
for(const c of cards){const f=c.querySelector('form'),ss=Array.from(c.querySelectorAll('select')),key=c.querySelector('.explain');c.classList.add('enhanced');
 f.addEventListener('change',()=>{discard(c);summarize();});
 f.addEventListener('submit',e=>{e.preventDefault();const blank=ss.find(s=>s.value==='');if(blank){discard(c);summarize();blank.focus();return;}const opts=ss.map(s=>s.selectedOptions[0]),matches=opts.map(o=>o.dataset.match==='1');
  c.querySelector('.marks').replaceChildren(...opts.map((o,j)=>{const p=document.createElement('p');p.textContent='判斷 '+(j+1)+'｜'+(matches[j]?'有依據。':'再核對。')+o.dataset.why;return p;}));saved.set(c.id,matches);key.classList.add('shown');summarize();key.focus();});
 c.querySelector('.again').addEventListener('click',e=>{e.preventDefault();f.reset();discard(c);summarize();ss[0].focus();});
}
clear.addEventListener('click',()=>{for(const c of cards){c.querySelector('form').reset();discard(c);}summarize();cards[0].querySelector('select').focus();});document.getElementById('record-board').hidden=false;summarize();
})();
