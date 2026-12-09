import {runDeck} from '../spice-session.mjs';
import {fileLink} from '../a6/evidence.mjs';
import * as drawing from '../../workspace/svg.mjs';
import {lambdaData,lambdaCsv,lambdaFigure,lambdaSection} from './figure.mjs';
const p=id=>document.getElementById(id), out=(id,name,bytes,type)=>fileLink(p(id),name,bytes,type);
const diagram=lambdaSection(drawing);
p('section').innerHTML=diagram;
out('sectionFile','clm-section.svg',diagram+'\n','image/svg+xml');
async function run(){
 p('run').disabled=true;
 p('status').textContent='正在執行 ngspice…';
 p('graph').textContent='';
 for(const id of ['graphFile','csv','deck','config'])p(id).hidden=true;
 try{
  const r=await fetch(new URL('./fixed-vgs.cir',import.meta.url));
  if(!r.ok)throw Error('Deck unavailable');
  const deck=await r.text(),d=lambdaData(await runDeck(deck));
  if(d.x.length!==181||d.ideal.length!==d.x.length||d.clm.length!==d.x.length||Math.abs(d.x[90]-.90)>1e-8)throw Error('Unexpected sweep');
  const graph=lambdaFigure(d,drawing);
  p('graph').innerHTML=graph;
  out('graphFile','clm-current.svg',graph+'\n','image/svg+xml');
  out('csv','clm-current.csv',lambdaCsv(d),'text/csv');
  out('deck','fixed-vgs.cir',deck,'text/plain');
  const cfg={route:'/principle-explorer-pages/courses/labs/cmos/clm/',vgs_V:.9,vds_V:[0,1.8,.01],vt_V:.45,kp_A_per_V2:110e-6,lambda_invV:[0,.04],temperature_C:25,width_um:1,length_um:.18};
  out('config','clm-case.json',JSON.stringify(cfg,null,2)+'\n','application/json');
  p('status').textContent=`${d.x.length} 點 · ngspice DC。VDS＝0.90 V：λ＝0 為 ${(d.ideal[90]*1e6).toFixed(3)} µA；λ＝0.04 為 ${(d.clm[90]*1e6).toFixed(3)} µA。`;
 }catch{p('status').textContent='求解未完成，請重新執行。';}
 finally{p('run').disabled=false;}
}
p('run').addEventListener('click',run);
run();
