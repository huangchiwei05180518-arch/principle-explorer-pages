import {wheel,schedule,starts,pair,conclusion} from './model.mjs';
const $=id=>document.getElementById(id),a=$('ra'),b=$('rb'),when=$('when'),msg=$('shift-msg'),wheelSlot=$('wheel'),legend=$('legend'),blank='兩人都從同一個週一算。還沒有標出任何人的位置。';
function wipe(reset=false){$('look').hidden=true;msg.textContent='';wheelSlot.innerHTML=wheel();legend.textContent=blank;if(reset){a.value='';b.value='';}}
when.onchange=()=>{wipe(true);a.focus();};a.oninput=b.oninput=()=>wipe();$('redo-shift').onclick=()=>{wipe(true);a.focus();};
$('shift-form').onsubmit=e=>{e.preventDefault();const z=schedule(Number(when.value),a.value,b.value);if(z.ok){$('look').hidden=false;wheelSlot.innerHTML=wheel(z.pair);legend.textContent='方框標出甲的 '+z.pair[0]+' 號，虛線圈標出乙的 '+z.pair[1]+' 號。'+(z.pair[0]===z.pair[1]?'兩個框疊在同一班。':'兩個框分別在不同班。');}else{wipe();(z.field==='a'?a:b).focus();}msg.textContent=z.msg;};
const f=$('factor'),x=$('x'),y=$('y'),pr=[...$('compare').querySelectorAll('input')],cl=[...$('verdict').querySelectorAll('input')],pmsg=$('pair-msg'),cmsg=$('claim-msg');let seen=starts().seen;
for(const el of [x,y])for(const v of ['','0','1','2','3','4','5']){const o=document.createElement('option');o.value=v;o.textContent=v===''?'先選一班':v;el.append(o);}
function draw(){const led=$('ledger');led.replaceChildren();seen.forEach((v,i)=>{const n=document.createElement('li'),first=document.createElement('strong'),last=document.createElement('span');first.textContent='輸入 '+i;last.textContent=v===null?'未觀察':'輸出 '+v;n.append(first,last);if(v!==null)n.className='observed';led.append(n);});}
function unpick(arr){arr.forEach(r=>{r.checked=false;});}
function stale(){pmsg.textContent='';cmsg.textContent='';unpick(cl);}
function reset(focus=false){seen=starts().seen;draw();x.value='';y.value='';unpick(pr);stale();if(focus)x.focus();}
x.onchange=y.onchange=()=>{unpick(pr);stale();};pr.forEach(r=>r.onchange=stale);cl.forEach(r=>r.onchange=()=>{cmsg.textContent='';});f.onchange=()=>reset(true);$('clear').onclick=()=>reset(true);
$('compare').onsubmit=e=>{e.preventDefault();const z=pair(Number(f.value),seen,x.value,y.value,pr.find(el=>el.checked)?.value);cmsg.textContent='';unpick(cl);pmsg.textContent=z.msg;if(z.ok){seen=z.seen;draw();}else{(z.field==='x'?x:z.field==='y'?y:pr[0]).focus();}};
$('verdict').onsubmit=e=>{e.preventDefault();const cc=cl.find(el=>el.checked);cmsg.textContent=conclusion(seen,cc?.value).msg;if(!cc)cl[0].focus();};
reset();$('shift-ui').hidden=false;$('shift-form-ui').hidden=false;$('table-ui').hidden=false;
