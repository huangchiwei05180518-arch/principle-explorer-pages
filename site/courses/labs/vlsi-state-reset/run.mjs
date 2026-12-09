import {graph,sample,replay,svg} from './model.mjs';
import {fileLink} from '../cmos/a6/evidence.mjs';
const get=id=>document.getElementById(id),mode=get('mode'),edge=get('edge');
const diag=svg();get('diagram').innerHTML=diag;
fileLink(get('svg-file'),'state-feedback.svg',diag+'\n','image/svg+xml');
function update(){
 const trace=replay(mode.value),{input,before,D,after,Y}=trace[Number(edge.value)];
 get('activeInput').textContent='輸入 (rst, a, b)＝('+[input.rst,input.a,input.b].join(', ')+')。更新後可見輸出 Y＝'+Y+'。';
 const rows=[['上升緣前的 Q',before],['本次要寫入的 D',D],['上升緣後的 Q',after]];
 get('values').replaceChildren(...rows.map(([label,values])=>{
  const dl=document.createElement('dl'),dt=document.createElement('dt'),dd=document.createElement('dd');
  dt.textContent=label;dd.textContent=Object.entries(values).map(([k,v])=>k+'＝'+v).join('、');dl.append(dt,dd);return dl;
 }));
 fileLink(get('trace-file'),'reset-trace-'+mode.value+'.json',JSON.stringify({graph,sample,trace},null,2)+'\n','application/json');
}
mode.addEventListener('change',update);edge.addEventListener('change',update);update();mode.disabled=false;edge.disabled=false;
