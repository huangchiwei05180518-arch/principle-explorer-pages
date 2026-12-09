import {evaluate,PARAMETERS} from './phase-model.mjs';
const $=id=>document.getElementById(id),temp=$('phase-temperature'),fraction=$('phase-fraction'),prediction=$('phase-prediction'),answer=$('phase-answer'),feedback=$('phase-feedback'),plot=$('phase-plot');
function update(){ $('phase-temperature-value').textContent=temp.value;$('phase-fraction-value').textContent=(Number(fraction.value)/100).toFixed(2);answer.hidden=true;plot.hidden=true;feedback.textContent='條件或預測已更動，請重新核對。'; }
function reveal(){
 if(!prediction.value){feedback.textContent='先預測哪一種相份額具有最低的總 G。';prediction.focus();return;}
 const a=evaluate(Number(temp.value),Number(fraction.value)/100);
 feedback.textContent=prediction.value===a.equilibrium?'預測符合這個模型。請把判斷接回曲線斜率。':'再看總 G 的斜率：最低點不是一定在目前選取的份額。';
 const names={solid:'全固態（x=0）',liquid:'全液態（x=1）',coexist:'所有相份額在本模型中有相同的總 G'};
 answer.textContent=`Δg = g液 − g固 = ${a.dg.toFixed(0)} J/mol；目前固態 ${a.solid.toFixed(2)} mol、液態 ${a.liquid.toFixed(2)} mol。G − n g固 = ${a.relativeG.toFixed(0)} J。最低：${names[a.equilibrium]}。`;
 const y=v=>145-v/20; // same fixed ±2000 J scale at every temperature
 $('phase-line').setAttribute('d',`M 70 145 L 490 ${y(a.n*a.dg)}`);
 $('phase-marker').setAttribute('cx',70+420*a.x);$('phase-marker').setAttribute('cy',y(a.relativeG));
 $('phase-plot-title').textContent=`${a.T} K：總自由能對液相份額。${names[a.equilibrium]}。`;
 answer.hidden=false;plot.hidden=false;
}
for(const e of [temp,fraction])e.addEventListener('input',update);prediction.addEventListener('change',update);$('phase-check').addEventListener('click',reveal);
$('phase-reset').addEventListener('click',()=>{temp.value='950';fraction.value='50';prediction.value='';update();feedback.textContent='已重設。先預測，再核對。';temp.focus();});
$('phase-temperature-value').textContent=temp.value;$('phase-fraction-value').textContent='0.50';
