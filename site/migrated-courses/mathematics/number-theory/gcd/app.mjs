import {trial,pairs,start,status,div,advance,ribbons} from './model.mjs';
const $=id=>document.getElementById(id), gauge=$('gauge'), form=$('fit-form'), picks=[...form.querySelectorAll('input[type=radio]')],fit=$('fit-note'),measure=$('measure'), rem=$('remainder'), entry=$('chain-form');
function clearFit(unpick=true){if(unpick)picks.forEach(p=>{p.checked=false;});measure.innerHTML=ribbons();fit.textContent='';$('fit-return').hidden=true;}
gauge.onchange=()=>clearFit();picks.forEach(p=>p.onchange=()=>clearFit(false));
form.onsubmit=e=>{e.preventDefault();const pick=picks.find(r=>r.checked);if(!pick){fit.textContent='請先判斷這把尺在哪一對長度上可用。';picks[0].focus();return;}const d=Number(gauge.value),{rows,code}=trial(d);measure.innerHTML=ribbons(d);const report=rows.map(z=>z.n+' ÷ '+d+' 餘 '+z.r).join('；');fit.textContent=(pick.value===code?'你的判斷相符。':'核對量尺後，請修正原先的判斷。')+report+'。'+(code==='both'?'三條都分得盡，所以前後兩對都可以。':rows[1].r!==0?'保留的 30 本身就分不盡；兩對都不行。':'30 可以整分，但 84 和 24 都有剩；兩對都不行。');$('fit-return').hidden=false;};
$('fresh-fit').onclick=()=>{clearFit();picks[0].focus();};
let s;function chain(msg=''){const st=status(s);const list=$('trace');list.replaceChildren();for(const h of s.history){const li=document.createElement('li');li.textContent=h.a+' = '+h.q+' × '+h.b+' + '+h.r+'。保留 ('+h.b+', '+h.r+')。';list.append(li);}
 const active=st==='work';entry.hidden=!active;$('prompt').textContent=active?'目前這一對是 ('+s.a+', '+s.b+')。'+s.a+' = '+div(s.a,s.b).q+' × '+s.b+' + □。':st==='done'?'停在 ('+s.a+', 0)。答案是 '+s.a+'，不是 0：它是最後的非零數，且每個正因數都能整除 0。':'(0, 0) 不在本篇求值範圍內：所有正整數都是兩個 0 的因數，沒有最大的一個。';
 rem.value='';$('chain-note').textContent=msg;$('undo').disabled=s.history.length===0;
}
function resetChain(){s=start(pairs[Number($('pair').value)]);chain();}
$('pair').onchange=resetChain;$('fresh-chain').onclick=()=>{resetChain();if(status(s)==='work')rem.focus();else $('pair').focus();};
$('undo').onclick=()=>{if(!s.history.length)return;const h=s.history.at(-1);s={a:h.a,b:h.b,history:s.history.slice(0,-1)};chain('退回 ('+s.a+', '+s.b+')。請重新填這一步的餘數。');rem.focus();};
entry.onsubmit=e=>{e.preventDefault();const go=advance(s,rem.value);if(go.error){$('chain-note').textContent=go.error;rem.focus();return;}s=go.s;chain(status(s)==='work'?'餘數正確。下一對是 ('+s.a+', '+s.b+')。':'');if(status(s)==='work')rem.focus();else $('prompt').focus();};
clearFit();resetChain();$('fit-ui').hidden=false;$('chain-ui').hidden=false;$('plain-bars').hidden=true;
