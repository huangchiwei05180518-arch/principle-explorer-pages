'use strict';
(function(){
const cases=[...document.querySelectorAll('.case')],states=new Map(),tally=document.getElementById('case-tally'),reset=document.getElementById('start-over');
const update=()=>{let matches=0;for(const score of states.values())matches+=score;tally.textContent=states.size?'已核對 '+states.size+' / '+cases.length+' 案；這些答案有 '+matches+' / '+states.size*2+' 個判斷符合證據。改選會把那一案移回待核對。':'還沒有核對紀錄。四案可自由選做，這裡只記這次開頁的選擇。';reset.hidden=states.size===0&&!cases.some(c=>[...c.querySelectorAll('select')].some(s=>s.value));};
for(const c of cases){
 const form=c.querySelector('form'),selects=[...form.querySelectorAll('select')],sol=c.querySelector('.case-solution'),msg=c.querySelector('.case-messages');
 const clear=()=>{sol.classList.remove('opened');msg.replaceChildren();states.delete(c.id);update()};
 const retry=c.querySelector('.again');retry.addEventListener('click',e=>{e.preventDefault();form.reset();clear();selects[0].focus()});
 form.addEventListener('change',clear);
 form.addEventListener('submit',e=>{
  e.preventDefault();let empty=selects.find(s=>s.value==='');if(empty){clear();empty.focus();return}
  msg.replaceChildren();let score=0;
  selects.forEach((s,i)=>{const o=s.selectedOptions[0],ok=o.dataset.correct==='yes';if(ok)score++;const p=document.createElement('p');p.className='decision-line';p.textContent=(i+1)+'｜'+(ok?'有依據。':'再看一次。')+o.dataset.feedback;msg.append(p)});
  states.set(c.id,score);sol.classList.add('opened');update();sol.focus();
 });
 c.classList.add('js-mode');
}
reset.addEventListener('click',()=>{for(const c of cases){c.querySelector('form').reset();c.querySelector('.case-messages').replaceChildren();c.querySelector('.case-solution').classList.remove('opened')}states.clear();update();cases[0].querySelector('select').focus()});
document.getElementById('session-result').hidden=false;update();
})();
