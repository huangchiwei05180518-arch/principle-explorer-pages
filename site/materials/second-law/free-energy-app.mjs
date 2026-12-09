import {toy} from './free-energy-model.mjs';
const $=id=>document.getElementById(id);const t=$('temperature'),p=$('prediction'),out=$('results'),f=$('feedback');
function clear(){out.hidden=true;out.textContent='';f.textContent='條件已修改，請重新預測與檢查。';$('temperature-value').textContent=t.value;}
t.addEventListener('input',()=>{p.value='';clear();});p.addEventListener('change',clear);
$('check').addEventListener('click',()=>{if(!p.value){f.textContent='先預測 A → B 的 ΔF 正負。';out.hidden=true;return;}const T=Number(t.value),r=toy(T);f.textContent=p.value===r.kind?'預測正確。':'再看材料與熱庫兩筆熵帳。';out.textContent=`材料 ΔS = +3 J/K；熱庫 ΔS = ${r.bath.toFixed(3)} J/K；總熵變 = ${r.total.toFixed(3)} J/K。ΔF = ${r.potential.toFixed(0)} J。${r.kind==='down'?'A → B 降低自由能，但本模型不提供速率或保證通道存在。':r.kind==='up'?'在指定條件下，無其他效果的 A → B 不允許。':'兩端 F 相同；這不足以證明整段可逆、會轉換或已達穩定平衡。'}`;out.hidden=false;});
$('reset').addEventListener('click',()=>{t.value='300';p.value='';clear();f.textContent='已重設，尚未檢查。';t.focus();});
