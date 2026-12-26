import {cases,check,tr,fig} from './model.mjs';
const $=id=>document.getElementById(id),cs=$('case'),modes=[...$('proof').querySelectorAll('input[type=radio]')],s=$('coef'),p=$('p'),q=$('q'),origin=$('origin'),msg=$('msg'),view=$('view'),cap=$('caption');
let accepted=null;const picked=()=>modes.find(r=>r.checked)?.value,which=()=>Number(cs.value),current=()=>cases[which()];
function list(select,m,empty){select.replaceChildren();for(let i=empty?-1:0;i<m;i++){const o=document.createElement('option');o.value=i<0?'':String(i);o.textContent=i<0?'先選班號':String(i);select.append(o);}select.value=empty?'':'1';}
function clearResult(){accepted=null;msg.textContent='';$('travel').hidden=true;$('again').hidden=true;$('trace').textContent='';const [a,m]=current();view.innerHTML=fig('neutral',a,m);cap.textContent='班號從左讀到右；問號表示尚未驗證有無回程乘數，並非已知有逆。';}
function fields(){const mode=picked();$('unit-fields').hidden=mode!=='unit';$('no-fields').hidden=mode!=='collision';s.value='';p.value='';q.value='';clearResult();}
function reset(focus=false){modes.forEach(r=>r.checked=false);const [,m]=current();list(p,m,true);list(q,m,true);list(origin,m,false);fields();if(focus)modes[0].focus();}
function trip(){if(accepted?.kind!=='unit')return;const {a,m,v}=accepted,x=Number(origin.value),y=tr(a,m,x),z=tr(v,m,y);view.innerHTML=fig('unit',a,m,accepted,x);$('trace').textContent='原班 '+x+'，乘 '+a+' 到 '+y+'，再乘 '+v+' 回 '+z+'。每一步均取模 '+m+' 的標準班號。';cap.textContent=$('trace').textContent;}
modes.forEach(r=>r.onchange=fields);s.oninput=p.onchange=q.onchange=clearResult;cs.onchange=()=>reset(true);$('reset').onclick=()=>reset(true);origin.onchange=trip;
$('proof').onsubmit=e=>{e.preventDefault();clearResult();const z=check(which(),picked(),s.value,p.value,q.value);msg.textContent=z.msg;if(!z.ok){({mode:modes[0],s,p,q}[z.field]).focus();return;}accepted=z;$('again').hidden=false;if(z.kind==='unit'){$('travel').hidden=false;origin.value='1';trip();}else{view.innerHTML=fig('collision',z.a,z.m,z);cap.textContent='兩條線會在同一個輸出 '+z.u+'；左側的 '+z.x+' 和 '+z.y+' 是不同班。';}};
reset();$('picker').hidden=false;$('lab-ui').hidden=false;
