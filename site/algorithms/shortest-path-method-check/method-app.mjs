import {defend,classifySubmission} from './method-model.mjs';
const qs=(s,root=document)=>root.querySelector(s),all=(s,root=document)=>[...root.querySelectorAll(s)];
const cards=all('.method-card'),picker=qs('#case-picker');
function show(key){for(const card of cards)card.hidden=card.dataset.case!==key;}
const hashKey=location.hash.replace(/^#case-/,'');if(cards.some(c=>c.dataset.case===hashKey))picker.value=hashKey;
show(picker.value);qs('#picker-label').hidden=false;
picker.addEventListener('change',()=>show(picker.value));
window.addEventListener('hashchange',()=>{const k=location.hash.replace(/^#case-/,'');if(cards.some(c=>c.dataset.case===k)){picker.value=k;show(k);}});
for(const card of cards){
 const answer=qs('.m-answer',card),summary=qs('summary',answer),notice=qs('.m-notice',card),feedback=qs('.m-feedback',card),why=qs('.m-reason',card),picks=all('input[type=radio]',card);
 const reset=()=>{answer.open=false;notice.textContent='';feedback.hidden=true;feedback.textContent='';};
 for(const x of [...picks,why])x.addEventListener('change',reset);
 summary.addEventListener('click',e=>{
  if(answer.open)return;
  const method=picks.find(x=>x.checked)?.value;
  if(!method||!why.value){e.preventDefault();notice.textContent=method?'請再選支持這項作法的理由。':'請先選一種作法，再選理由。';(method?why:picks[0]).focus();return;}
  const result=defend(card.dataset.case,method,why.value);feedback.textContent=result.text;feedback.hidden=false;notice.textContent='';
 });
}
const choices=all('[data-output]'),out=qs('#out-answer'),onote=qs('#out-notice'),ofeedback=qs('#out-feedback');
for(const x of choices)x.addEventListener('change',()=>{out.open=false;ofeedback.hidden=true;ofeedback.textContent='';onote.textContent='';});
qs('summary',out).addEventListener('click',e=>{
 if(out.open)return;
 const missing=choices.find(x=>!x.value);if(missing){e.preventDefault();onote.textContent='請先替三個起終點各選一個結果。';missing.focus();return;}
 const labels={st:'S → T',su:'S → U',ut:'U → T'};const check=classifySubmission(Object.fromEntries(choices.map(x=>[x.dataset.output,x.value])));
 const wrong=check.filter(x=>!x.correct);ofeedback.textContent=wrong.length?'請特別對照 '+wrong.map(x=>labels[x.k]).join('、')+'：要先從起點進入環，再從環走到目的站。':'三個結果均吻合。下面的路線或方向限制才是各自的證據。';ofeedback.hidden=false;onote.textContent='';
});
