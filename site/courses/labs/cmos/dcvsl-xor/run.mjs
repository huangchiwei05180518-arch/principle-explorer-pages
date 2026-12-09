import {runDeck} from '../spice-session.mjs';
import {fileLink} from '../a6/evidence.mjs';
import {makeDeck,analyze,vdd} from './model.mjs';
import {diagram} from './schematic.mjs';
const $=id=>document.getElementById(id);
const deck=makeDeck(),svg=diagram(window.CmosSchematic,deck);
$('schematic').innerHTML=svg;
fileLink($('export-diagram'),'static-dcvsl-xor.svg',svg,'image/svg+xml');
fileLink($('export-deck'),'static-dcvsl-xor.cir',deck);
const names=['A','B','C','D','右 Y','左 Y̅'],colors=['#33564e','#426888','#734578','#885833','#9d4b24','#554394'];
const fmt=v=>(Math.abs(v)<.0005?0:v).toFixed(3);
function plot({time,values,observed}){
 const span=time.at(-1),x=t=>58+t/span*574,y=(v,i)=>61+38*i-12*v;
 const line=(d,s,w=1)=>'<path d="'+d+'" stroke="'+s+'" stroke-width="'+w+'" fill="none"/>';
 const text=(x,y,s)=>'<text x="'+x+'" y="'+y+'">'+s+'</text>';
 const trace=values.map((v,i)=>line('M58 '+y(0,i)+'H632','#c6d1c9')+text(4,y(.9,i)+5,names[i])+line(Array.from(time,(t,j)=>(j?'L':'M')+x(t).toFixed(2)+' '+y(v[j],i).toFixed(2)).join(''),colors[i],1.75)).join('');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 663 284" role="img" aria-label="四輸入直流穩態比較波形" font-size="13" font-family="system-ui,sans-serif"><rect width="663" height="284" fill="#fffdf7"/>'+text(5,20,'每列 0–1.8 V；淡線是穩定後的取樣。')+observed.map(r=>line('M'+x(r.ns*1e-9)+' 31V253','#d8c9a9')).join('')+trace+[0,12,24,36,48].map(n=>text(x(n*1e-9)-3,278,n)).join('')+text(638,278,'ns')+'</svg>';
}
$('run').onclick=async()=>{
 $('run').disabled=true;$('status').textContent='正在執行 ngspice…';
 try{
  const prepared=analyze(await runDeck(deck)),graph=plot(prepared);
  const rows=prepared.observed.map(r=>{
   if(Math.abs(r.y-r.expectedY*vdd)>.025||Math.abs(r.yb-r.expectedYb*vdd)>.025)throw Error('穩定讀值與路徑判斷不符：'+r.bits);
   const tr=document.createElement('tr');for(const x of [r.bits,fmt(r.yb),fmt(r.y)]){const td=document.createElement('td');td.textContent=x;tr.append(td);}return tr;
  });
  $('wave').innerHTML=graph;$('samples').querySelector('tbody').replaceChildren(...rows);$('samples').hidden=false;
  fileLink($('export-wave'),'static-dcvsl-xor-wave.svg',graph,'image/svg+xml');
  fileLink($('export-csv'),'static-dcvsl-xor-samples.csv',['ABCD,time_ns,Ybar_V,Y_V',...prepared.observed.map(r=>[r.bits,r.ns,r.yb,r.y].join(','))].join('\n')+'\n');
  $('status').textContent='16 組＋回到 0000：穩定讀值與導通路徑相符。';
 }catch(e){$('status').textContent='模擬未完成：'+e.message;}finally{$('run').disabled=false;}
};
