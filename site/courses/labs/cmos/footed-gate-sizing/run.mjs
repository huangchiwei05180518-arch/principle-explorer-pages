import {runDeck} from '../spice-session.mjs';
import {fileLink} from '../a6/evidence.mjs';
import {valid,gates,effort,deck,checkWave} from './model.mjs';
import {diagram} from './figure.mjs';
const q=id=>document.getElementById(id),sym=window.CmosSchematic,whole=diagram(sym);
q('schematic').innerHTML=whole;
fileLink(q('all-svg'),'a5-fig925-dynamic-gates.svg',whole,'image/svg+xml');
const url=new URL(location.href);
q('gate').value=valid(url.searchParams.get('gate'));
function draw(){
 const id=q('gate').value,w=effort(id);
 q('readout').textContent=gates[id].label+'：最差單條導通路徑 R/R單位＝'+w.worst+'；gᵈ＝'+w.g+'/3，pᵈ＝'+w.p+'/3。';
 q('values').hidden=true;q('status').textContent='';
 fileLink(q('one-svg'),'a5-fig925-'+id+'.svg',diagram(sym,id),'image/svg+xml');
 fileLink(q('deck'),'a5-fig925-'+id+'.cir',deck(id));
}
q('gate').onchange=()=>{url.searchParams.set('gate',q('gate').value);history.replaceState(null,'',url);draw();};
q('run').onclick=async()=>{
 const id=q('gate').value;q('run').disabled=q('gate').disabled=true;q('values').hidden=true;q('status').textContent='正在跑 ngspice…';
 try{
  const rows=checkWave(id,await runDeck(deck(id)));
  q('values').querySelector('tbody').replaceChildren(...rows.map(p=>{
   const tr=document.createElement('tr');
   for(const x of [p.a,id==='inv'?'—':p.b,p.pre.toFixed(3),p.eval.toFixed(3)]){
    const td=document.createElement('td');td.textContent=x;tr.append(td);
   }
   return tr;
  }));
  q('values').hidden=false;q('status').textContent='各組輸入的預充與評估均符合接線。';
 }catch(e){q('status').textContent='尚未驗證：'+e.message;}
 finally{q('run').disabled=q('gate').disabled=false;}
};
draw();

