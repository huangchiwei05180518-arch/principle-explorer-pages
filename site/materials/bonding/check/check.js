(()=>{'use strict';
function evaluate(correct,choice){return choice==null?'empty':Number(choice)===Number(correct)?'ok':'review'}
function count(states){const done=states.filter(x=>x==='ok'||x==='review');return [done.length,done.filter(x=>x==='ok').length,done.filter(x=>x==='review').length]}
if(typeof module!=='undefined'&&module.exports)module.exports={evaluate,count};if(typeof document==='undefined')return;
const cases=[...document.querySelectorAll('.case')],t=document.getElementById('tally'),states=cases.map(()=>null);
function render(){const [done,ok,rev]=count(states);t.textContent='本次已核對 '+done+' / '+cases.length+' 案，其中 '+ok+' 案有資料支持、'+rev+' 案可再檢查。修改選項後需重新核對。';}
cases.forEach((card,i)=>{const box=card.querySelector('.response'),feed=card.querySelector('.response-text'),inputs=[...box.querySelectorAll('input')],reasons=[...box.querySelectorAll('[data-reason]')];inputs.forEach(r=>r.addEventListener('change',()=>{feed.textContent='';states[i]=null;render()}));box.querySelector('button').addEventListener('click',()=>{const choice=inputs.find(r=>r.checked)?.value,answer=evaluate(card.dataset.correct,choice);states[i]=answer==='empty'?null:answer;feed.textContent=answer==='empty'?'請先選一項結論，再核對。':(answer==='ok'?'有資料支持。':'還不能這樣推出。')+reasons.find(n=>n.dataset.reason===choice).textContent;render()});box.hidden=false});t.hidden=false;render();
})();
