import {runDeck} from '../spice-session.mjs';
import {fileLink} from '../a6/evidence.mjs';
import {deck,analyze,nextSchematic} from './model.mjs';
const $=id=>document.getElementById(id),status=$('status');
const model=deck(),svg=nextSchematic(window.CmosSchematic,model);
$('schematic').innerHTML=svg;
fileLink($('export-diagram'),'static-dcvsl-nand.svg',svg,'image/svg+xml');
fileLink($('export-deck'),'static-dcvsl-nand.cir',model);
const names=['A','B','Y','Y̅'],fmt=v=>(Math.abs(v)<.0005?0:v).toFixed(3);
export function renderWave({time,values,observed}){
 const x=t=>60+t*1e8*465,y=(v,i)=>66+54*i-v*21;
 const t=(x,y,a)=>'<text x="'+x+'" y="'+y+'">'+a+'</text>';
 const l=(d,c,w=1)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" fill="none"/>';
 const steps=Array.from({length:6},(_,i)=>i*2);
 const samples=observed.map(a=>l('M'+x(a.ns*1e-9)+' 19V244','#c7a987')).join('');
 const colors=['#306b63','#435c8a','#994a29','#523a80'];
 const lines=values.map((v,i)=>l('M60 '+y(0,i)+'H525','#b8c9c0')+t(7,y(.9,i)+5,names[i])+
   l(Array.from(time,(value,j)=>(j?'L':'M')+x(value).toFixed(2)+' '+y(v[j],i).toFixed(2)).join(''),colors[i],2.1)).join('');
 const axis=steps.map(v=>t(x(v*1e-9)-4,255,v)).join('')+t(532,255,'ns');
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 566 263" role="img" font-family="system-ui,sans-serif" font-size="14" aria-label="A、B、Y 與反相輸出，四個輸入組合的重跑結果"><rect width="566" height="263" fill="#fffdf7"/>'+t(9,16,'每列 0–1.8 V；淡線為穩態取樣。')+samples+lines+axis+'</svg>';
}
$('run').onclick=async()=>{
 $('run').disabled=true;status.textContent='正在執行 ngspice…';
 try{
  const info=analyze(await runDeck(model)),out=renderWave(info);
  $('wave').innerHTML=out;
  const rows=info.observed.map(({input,y,yb})=>{
   const tr=document.createElement('tr');
   for(const v of [input.join(''),fmt(y),fmt(yb)]){const td=document.createElement('td');td.textContent=v;tr.append(td);}
   return tr;
  });
  $('samples').querySelector('tbody').replaceChildren(...rows);$('samples').hidden=false;
  fileLink($('export-wave'),'static-dcvsl-nand-wave.svg',out,'image/svg+xml');
  const csv=['time_s,a_V,b_V,y_V,yb_V',...Array.from(info.time,(t,i)=>[t,...info.values.map(v=>v[i])].join(','))].join('\n')+'\n';
  fileLink($('export-csv'),'static-dcvsl-nand-wave.csv',csv,'text/csv');
  status.textContent='已重算四種輸入和回到 00 的兩軌電壓。';
 }catch(e){status.textContent='模擬未完成：'+e.message;}finally{$('run').disabled=false;}
};
