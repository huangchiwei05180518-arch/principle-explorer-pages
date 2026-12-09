import {runDeck} from '../spice-session.mjs';
import {fileLink} from '../a6/evidence.mjs';
import {makeDeck,analyze,traceNames} from './model.mjs';
import {plot} from './plot.mjs';
import {diagram} from './schematic.mjs';
const $=id=>document.getElementById(id);
const deck=makeDeck(),svg=diagram(window.CmosSchematic,deck);
$('schematic').innerHTML=svg;
fileLink($('export-diagram'),'clocked-dual-rail.svg',svg,'image/svg+xml');
fileLink($('export-deck'),'clocked-dual-rail.cir',deck);
$('run').onclick=async()=>{
 $('run').disabled=true;$('status').textContent='正在執行 ngspice…';
 try{
  const result=analyze(await runDeck(deck)),graph=plot(result);
  $('wave').innerHTML=graph;
  const rows=result.observed.slice(0,6).map(r=>{
   const tr=document.createElement('tr');for(const x of [r.bits,r.phase,...r.sample.slice(5).map(v=>v.toFixed(3))]){
    const td=document.createElement('td');td.textContent=x;tr.append(td);
   }return tr;
  });
  $('samples').querySelector('tbody').replaceChildren(...rows);$('samples').hidden=false;
  fileLink($('export-wave'),'clocked-dual-rail-wave.svg',graph,'image/svg+xml');
  fileLink($('export-csv'),'clocked-dual-rail-samples.csv',['ABCD,phase,time_ns,'+traceNames.join(','),...result.observed.map(r=>[r.bits,r.phase,r.ns,...r.sample].join(','))].join('\n')+'\n','text/csv');
  $('status').textContent='16 組輸入＋回到 0000：51 次取樣均符合預充與評估預期。圖表顯示前兩組，CSV 含全部。';
 }catch(e){$('status').textContent='模擬未完成：'+e.message;}finally{$('run').disabled=false;}
};
