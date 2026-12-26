import {presets,predict,verify,chart,solve} from './model.mjs';
const $=id=>document.getElementById(id),chooser=$('trial'),g=$('g'),opts=[...$('gate').querySelectorAll('input[type=radio]')],picks=$('picks'),gateMsg=$('gate-msg'),ans=$('set-msg'),assembly=$('assembly'),audit=$('audit'),look=$('look');let buttons=[],ticket=null;
const idx=()=>Number(chooser.value),current=()=>presets[idx()];
function plot(on){const [a,b,m]=current();audit.innerHTML=chart(a,b,m,on);look.hidden=!on;const {period}=solve(a,b,m);$('audit-info').textContent=on?'上排是 x，下排是 ax 的標準餘數；刻度與目標同班才有雙框。'+(period>=2&&period<=5?'每一列正好 '+period+' 步，下一列的落點依序重複。':''):'方格暫時只列可能的步數，還沒顯示答案。';}
function clearSet(){ans.textContent='';plot(false);}
function closeGate(){ticket=null;gateMsg.textContent='';assembly.hidden=true;buttons.forEach(x=>x.checked=false);clearSet();}
function start(focus=false){g.value='';opts.forEach(x=>x.checked=false);picks.replaceChildren();buttons=[];const [,,m]=current();for(let x=0;x<m;x++){const l=document.createElement('label'),b=document.createElement('input'),t=document.createElement('span');b.type='checkbox';b.value=String(x);b.onchange=clearSet;t.textContent='x = '+x;l.append(b,t);picks.append(l);buttons.push(b);}closeGate();if(focus)g.focus();}
g.oninput=closeGate;opts.forEach(o=>o.onchange=closeGate);chooser.onchange=()=>start(true);$('reset').onclick=()=>start(true);
$('gate').onsubmit=e=>{e.preventDefault();closeGate();const z=predict(idx(),g.value,opts.find(o=>o.checked)?.value);gateMsg.textContent=z.msg;if(!z.ok){(z.key==='d'?g:opts[0]).focus();return;}ticket=z;if(!z.yes){plot(true);return;}assembly.hidden=false;buttons[0].focus();};
assembly.onsubmit=e=>{e.preventDefault();if(!ticket?.yes)return;const z=verify(idx(),buttons.filter(x=>x.checked).map(x=>Number(x.value)));ans.textContent=z.msg;plot(z.ok);if(!buttons.some(x=>x.checked))buttons[0].focus();};
start();$('interactive').hidden=false;
