import {runDeck} from '../spice-session.mjs';
import {fileLink} from '../a6/evidence.mjs';
import {data,csv,target,sampleParam,validateNet} from './model.mjs';
import {diagram} from './figure.mjs';
const q=id=>document.getElementById(id),symbols=window.CmosSchematic, url=new URL(location.href);
let result;
for(const ns of target)q('ns').add(new Option(ns+' ns',String(ns)));
q('ns').value=String(sampleParam(url.searchParams.get('ns')));
q('figure').innerHTML=diagram(symbols);
function draw(){
 const ns=sampleParam(q('ns').value),s=result.samples.find(x=>x.ns===ns);
 const output=diagram(symbols,result,ns);
 q('figure').classList.remove('pending');q('figure').innerHTML=output;
 q('status').textContent='游標 '+ns+' ns：φ '+s.v[0].toFixed(1)+'、A '+s.v[1].toFixed(1)+'、B '+s.v[2].toFixed(1)+'、Out '+s.v[3].toFixed(3)+'、X '+s.v[4].toFixed(3)+' V。';
 fileLink(q('exp-fig'),'a5-weak-pullup-sharing-'+ns+'ns.svg',output,'image/svg+xml');
}
q('ns').onchange=()=>{
 url.searchParams.set('ns',q('ns').value);history.replaceState(null,'',url);if(result)draw();
};
q('run').onclick=async()=>{
 q('run').disabled=true;q('ns').disabled=true;q('status').textContent='正在執行 ngspice…';
 try{
  const response=await fetch('./weak-pullup.cir');if(!response.ok)throw Error('網表讀取失敗');
  const net=validateNet(await response.text());result=data(await runDeck(net));
  q('ns').disabled=false;
  fileLink(q('exp-deck'),'a5-weak-pullup-sharing.cir',net);
  fileLink(q('exp-csv'),'a5-weak-pullup-sharing-raw.csv',csv(result),'text/csv');
  draw();
 }catch(e){q('status').textContent='未能完成：'+e.message;}finally{q('run').disabled=false;}
};
