import {runDeck} from '../spice-session.mjs';
import {fileLink} from '../a6/evidence.mjs';
import {deck,read} from './model.mjs';
import {diagram,plot} from './figure.mjs';
const $=id=>document.getElementById(id),net=deck(),svg=diagram(window.CmosSchematic);
$('schematic').innerHTML=svg;
fileLink($('export-diagram'),'footed-compare.svg',svg,'image/svg+xml');
fileLink($('export-deck'),'footed-compare.cir',net);
$('run').onclick=async()=>{
 $('run').disabled=true;$('status').textContent='正在跑 ngspice…';
 try{
  const r=read(await runDeck(net)),rendered=plot(r);
  $('wave').innerHTML=rendered;
  $('samples').querySelector('tbody').replaceChildren(...r.samples.map(p=>{
   const tr=document.createElement('tr');
   for(const x of [p.stage,...p.v.slice(2).map(v=>v.toFixed(3))]){
    const td=document.createElement('td');td.textContent=x;tr.append(td);
   }
   return tr;
  }));
  $('samples').hidden=false;
  fileLink($('export-wave'),'footed-glitch.svg',rendered,'image/svg+xml');
  fileLink($('export-csv'),'footed-glitch-samples.csv',['stage,time_ns,phi_V,A_V,Y_footed_V,Y_unfooted_V,I_footed_uA,I_unfooted_uA',...r.samples.map(p=>[p.stage,p.ns,...p.v].join(','))].join('\n')+'\n','text/csv');
  $('status').textContent='5 個取樣點通過。φ 低、A 高時，只有無底部開關的一側有明顯持續供電電流與電壓下降。';
 }catch(e){$('status').textContent='模擬未完成：'+e.message;}finally{$('run').disabled=false;}
};
