'use strict';
(function(){
const stages=['核心剛在左端；內部四區均尚未滑過。','核心移到甲、乙交界；只有甲換過近鄰。','核心移到乙、丙交界；甲、乙換過近鄰，丙、丁尚未。','核心移到丙、丁交界；甲、乙、丙換過近鄰，丁尚未。','核心已從右端逸出。四區都滑過一次；上半部相對下半部右移一個 b。'];
const names=['甲','乙','丙','丁'];
function panel(k){
const a=[];a.push('<g fill="#27473e" font-size="14" text-anchor="middle"><text x="156" y="21">沿滑移面看四個區域</text></g>');
for(let j=0;j<4;j++){let x=30+62*j,done=j<k;a.push('<g><rect x="'+x+'" y="44" width="62" height="52" fill="'+(done?'#cde4d7':'#fffdf6')+'" stroke="#536960"/><text x="'+(x+31)+'" y="65" text-anchor="middle" font-size="15" fill="#193c37">'+names[j]+'</text><text x="'+(x+31)+'" y="85" text-anchor="middle" font-size="13" fill="#193c37">'+(done?'已滑':'未滑')+'</text></g>');}
if(k<4){let x=30+62*k;a.push('<g fill="#9c461c"><path d="M'+(x-6)+' 34h12l-6 8z"/><path d="M'+x+' 99v10h1" stroke="#9c461c" stroke-width="2"/><text x="'+Math.min(260,Math.max(34,x))+'" y="127" text-anchor="middle" font-size="14">核心</text></g>');}else{a.push('<text x="153" y="125" text-anchor="middle" fill="#75401f" font-size="14">核心不在晶體內</text>');}return a.join('');
}
function atoms(k){
const c=2*k-1,d=31,x=j=>45.5+j*d,off=j=>k===0?0:k===4?d:j<c?d:j===c?d/2:0;
let a=['<path d="M21 82h279" stroke="#92512b" stroke-width="1.6" stroke-dasharray="5 3"/>'];
for(let j=0;j<8;j++){let b=x(j),t=b+off(j);a.push('<g stroke="#527a68" stroke-width="1.6"><path d="M'+t+' 38v27 M'+b+' 99v27"/></g>');
for(const [cx,cy] of [[t,38],[t,65],[b,99],[b,126]]){if(j===1&&cy===38)a.push('<path d="M'+cx+' 30l8 8-8 8-8-8z" fill="#9a4f2d" stroke="#4f2e20" stroke-width="1.3"/>');else a.push('<circle cx="'+cx+'" cy="'+cy+'" r="5.8" fill="#325e50"/>');}
}
if(k>0&&k<4){let xx=x(c)+d/2;a.push('<circle cx="'+xx+'" cy="65" r="10.6" fill="none" stroke="#973c22" stroke-width="2.2"/>');}
return a.join('');}
const vectors={a:['[1 −1 0]','1−1+0=0，方向在 (111) 面內；且屬於〈110〉，與選定的刃差排線 [1 1 −2] 也垂直。'],b:['[1 1 −2]','1+1−2=0，所以它在面內，但在本題它是線的方向；與自身不垂直，也不是〈110〉。'],c:['[1 1 1]','1+1+1=3，不在面內。在立方晶體它正是 (111) 的法向，不能當作這個面的滑移方向。'],d:['[1 0 0]','1+0+0=1；雖然沿立方體的一條邊，並不在指定的 (111) 面內。']};
function judge(k,v){return !v?'先選一種判斷，再核對已經滑過幾區。':(+v===k?'判斷正確。':'再跟著核心的位置數一次。')+stages[k];}
function choose(v){return !vectors[v]?'先選一個方向。':(v==='a'?'判斷正確。':'換一個候選方向。')+vectors[v][1];}
if(typeof module!=='undefined')module.exports={stages,panel,atoms,judge,choose}; if(typeof document==='undefined')return;
const $=i=>document.getElementById(i);let k=0;function paint(){ $('stage-panel').innerHTML=panel(k);$('atom-panel').innerHTML=atoms(k);$('atom-observe').textContent=['上、下八列對齊。菱形在最上排從左數第二個位置。','核心在甲、乙交界；菱形標記只右移半格。','核心在乙、丙交界；菱形標記已右移一格。','核心移到丙、丁交界；菱形停在剛才的位置。','所有上排標記各右移一格。核心已逸出，內部重新對齊；左右邊緣與起初不同。'][k];$('stage-desc').textContent='狀態 '+k+'／4：'+stages[k];$('step').textContent='狀態 '+k+'／4';$('back').disabled=k===0;$('forward').disabled=k===4;$('stage-feedback').textContent='';$('guess').value='';}
$('back').addEventListener('click',()=>{if(k>0){--k;paint();}});$('forward').addEventListener('click',()=>{if(k<4){++k;paint();}});$('origin').addEventListener('click',()=>{k=0;paint();});$('guess').addEventListener('change',()=>{$('stage-feedback').textContent='';});$('check-stage').addEventListener('click',()=>{$('stage-feedback').textContent=judge(k,$('guess').value);});$('direction').addEventListener('change',()=>{$('direction-feedback').textContent='';});$('check-dir').addEventListener('click',()=>{$('direction-feedback').textContent=choose($('direction').value);});['stage-controls','stage-quiz','dir-quiz'].forEach(i=>$(i).hidden=false);paint();
})();
