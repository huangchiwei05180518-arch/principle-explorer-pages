import {state,MODEL} from './pressure-model.mjs';
const $=id=>document.getElementById(id),T=$('temperature'),P=$('pressure'),kind=$('volume-kind'),prediction=$('prediction'),result=$('result'),feedback=$('feedback'),plot=$('pressure-plot');
const px=p=>70+(p/1e6-10)*22,py=t=>250-(t-996)*25;
function clear(){ $('temperature-value').textContent=T.value;$('pressure-value').textContent=P.value;result.textContent='';result.hidden=true;plot.setAttribute('hidden','');$('paper-check').open=false;feedback.textContent='條件或預測已修改，請重新核對。'; }
function check(){if(!prediction.value){feedback.textContent='先預測目前 T、P 下哪一相的 g 較低。';prediction.focus();return;}
 const a=state(Number(T.value),Number(P.value)*1e6,kind.value),names={solid:'固相較低',liquid:'液相較低',coexist:'兩相相等'};
 feedback.textContent=prediction.value===a.sign?'預測符合模型。再比較兩筆自由能差。':'再核對溫度項與壓力項，不要只看其中一項。';
 result.textContent=`溫度項 ${a.thermal.toFixed(1)} J/mol；壓力項 ${a.pressure.toFixed(1)} J/mol；Δg = ${a.dg.toFixed(1)} J/mol，${names[a.sign]}。此壓力的平衡熔點約 ${a.Tm.toFixed(1)} K。`;
 const left=state(MODEL.T0,MODEL.Pmin,kind.value),right=state(MODEL.T0,MODEL.Pmax,kind.value);
 $('boundary').setAttribute('d',`M ${px(MODEL.Pmin)} ${py(left.Tm)} L ${px(MODEL.Pmax)} ${py(right.Tm)}`);
 $('point').setAttribute('cx',px(a.P));$('point').setAttribute('cy',py(a.T));$('plot-title').textContent=`壓力為橫軸、溫度為縱軸。橘線為兩相等g邊界，所選狀態${names[a.sign]}。`;
 result.hidden=false;plot.removeAttribute('hidden');
}
function changedConditions(){prediction.value='';clear();}
T.addEventListener('input',changedConditions);P.addEventListener('input',changedConditions);kind.addEventListener('change',changedConditions);prediction.addEventListener('change',clear);$('check').addEventListener('click',check);$('reset').addEventListener('click',()=>{T.value='1000';P.value='25';kind.value='expand';prediction.value='';clear();feedback.textContent='已重設，先預測再核對。';T.focus();});

$('pressure-controls').hidden=false;
