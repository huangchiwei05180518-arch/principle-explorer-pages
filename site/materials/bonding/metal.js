(()=>{'use strict';
const wires={
 straight:['M39 96H282','燈亮','筆直、連通：迴路閉合，小燈亮。'],
 bent:['M39 96C110 96 101 130 165 130S227 96 282 96','燈亮','彎曲、連通：銅線仍接著兩端，迴路閉合，小燈仍亮。'],
 cut:['M39 96H139 M181 96H282','燈滅','剪斷、分開：兩段之間有空隙，這個低壓迴路中斷，小燈熄滅。']};
const occup=n=>Array.from({length:4},(_,i)=>Math.min(2,Math.max(0,4*n-2*(3-i))));
const reply=(n,g)=>!g?'請先選擇你的預測，再核對。':((n===1)===(g==='yes')?'判斷正確。':'再想一次。')+(n===1?'部分填滿：宏觀晶體在最高已佔能量附近仍有同帶空態，弱場下可改變佔據。':'整帶已滿：帶內沒有空位；若上一空帶隔著足夠的能隙，低溫弱場下不能靠這個滿帶產生通常的金屬電流。');
if(typeof module!=='undefined'&&module.exports)module.exports={wires,occup,reply};if(typeof document==='undefined')return;
const el=id=>document.getElementById(id),wire=el('wire-state'),fill=el('fill'),predict=el('predict');
function drawWire(){const [path,lamp,result]=wires[wire.value];el('cu-wire').setAttribute('d',path);el('lamp').setAttribute('fill',wire.value==='cut'?'#dee3df':'#ffce68');el('lamp-text').textContent=lamp;el('wire-result').textContent=result;}
function drawLevels(){const n=Number(fill.value);occup(n).forEach((count,i)=>el('levels').children[i].textContent='態 '+(4-i)+'　'+(count>0?'●':'○')+'　'+(count>1?'●':'○'));el('band-count').textContent=(4*n)+' 個電子，佔 8 個位置中的 '+(4*n)+' 個。';predict.value='';el('band-feedback').textContent='';}
wire.addEventListener('change',drawWire);fill.addEventListener('change',drawLevels);predict.addEventListener('change',()=>el('band-feedback').textContent='');el('check-fill').addEventListener('click',()=>{el('band-feedback').textContent=reply(Number(fill.value),predict.value)});drawWire();drawLevels();el('wire-controls').hidden=false;el('band-controls').hidden=false;
})();
