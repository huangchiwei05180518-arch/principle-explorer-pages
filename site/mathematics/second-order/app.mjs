import {exact,approximate,correction} from './model.mjs';
const $=s=>document.getElementById(s), n=$('n'),guess=$('guess'),result=$('result'),feedback=$('feedback');
function clear(){result.hidden=true;result.textContent='';feedback.textContent='已修改，請重新預測。';$('nv').textContent=n.value;}
n.addEventListener('input',()=>{guess.value='';clear();});guess.addEventListener('input',clear);
$('check').addEventListener('click',()=>{if(!/^\d+$/.test(guess.value.trim())){feedback.textContent='先輸入你預測的非負整數。';result.hidden=true;return;}const k=Number(n.value), e=exact(k),a=approximate(k);feedback.textContent=BigInt(guess.value.trim())===e?'預測正確。':'再用前兩項相加核對。';result.replaceChildren();for(const text of [`精確整數：a${k} = ${e}`,`電腦以小數計算公式：約 ${a.toPrecision(16)}`,`第二根的修正項：約 ${correction(k).toPrecision(6)}（正負會交替）`,k<2?'這是指定起點，不使用負索引。':`逐項核對：${exact(k-1)} + ${exact(k-2)} = ${e}`,`小數近似減去精確值的數值表示：約 ${(a-Number(e)).toExponential(3)}。目前 n ≤ 20，整數可精確轉成 Number；此比較不可無限制外推。`]){const p=document.createElement('p');p.textContent=text;result.append(p);}result.hidden=false;});
$('reset').addEventListener('click',()=>{n.value='4';guess.value='';clear();feedback.textContent='已重設，尚未檢查。';guess.focus();});
