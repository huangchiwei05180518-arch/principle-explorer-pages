import {stages,targets,replace,witness,integer} from './model.mjs';
const $=id=>document.getElementById(id);
let step=0;const row=$('row'),left=$('left'),right=$('right'),form=$('replace'),stage=$('stage'),tip=$('step-note');
const draw=(focus=false)=>{tip.textContent='';row.value='';left.value='';right.value='';$('log').replaceChildren();
 for(let i=0;i<step;i++){const el=document.createElement('li');el.textContent='2 = '+stages[i].exp+'。';$('log').append(el);}
 const st=stages[step];form.hidden=!st;$('back').disabled=step===0;stage.textContent=st?st.prompt:'只剩原數：2 = 3 × 70 − 8 × 26。可以退一步查符號，或到下方交另一張有效操作單。';
 if(st){$('left-name').textContent=st.bases[0]+' 的係數';$('right-name').textContent=st.bases[1]+' 的係數';}
 if(focus)stage.focus();};
for(const el of [row,left,right]){el.addEventListener('input',()=>{tip.textContent='';});}
form.onsubmit=e=>{e.preventDefault();const o=replace(step,row.value,left.value,right.value);if(o.state==='ok'){step++;draw(true);}else{(o.state==='row'?row:integer(left.value)!==null&&integer(right.value)===null?right:left).focus();}tip.textContent=o.note;};
$('back').onclick=()=>{if(step)step--;draw(true);};$('restart').onclick=()=>{step=0;draw(true);};
const sel=$('case'),box=$('numbers'),s=$('s'),t=$('t'),cs=[...$('witness').querySelectorAll('input[type=radio]')],note=$('target-note');
function clear(focus=false){cs.forEach(el=>el.checked=false);box.hidden=true;s.value='';t.value='';note.textContent='';const [a,b]=targets[Number(sel.value)];$('s-name').textContent='s：'+a+' 的係數';$('t-name').textContent='t：'+b+' 的係數';if(focus)cs[0].focus();}
cs.forEach(el=>el.onchange=()=>{box.hidden=el.value!=='yes';note.textContent='';s.value='';t.value='';});sel.onchange=()=>clear(true);[s,t].forEach(el=>el.oninput=()=>{note.textContent='';});
$('clear').onclick=()=>clear(true);$('witness').onsubmit=e=>{e.preventDefault();const o=witness(Number(sel.value),cs.find(el=>el.checked)?.value,s.value,t.value);note.textContent=o.note;if(o.state==='claim')cs[0].focus();if(o.state==='entry')(integer(s.value)===null?s:t).focus();};
draw();clear();$('work').hidden=false;$('target-ui').hidden=false;
