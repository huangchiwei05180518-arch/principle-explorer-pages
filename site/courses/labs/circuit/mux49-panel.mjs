import {runDeck} from '../cmos/spice-session.mjs';
import {cases,muxDeck,readMux,measure} from './mux49-model.mjs';
import {muxSvg} from './mux49-svg.mjs';

export function mountMux49(root,download,{simulate=runDeck}={}){
 const el=k=>root.querySelector('[data-m49="'+k+'"]');
 let revision=0, result=null;
 const show=()=>{
  revision++;result=null;el('deck').disabled=true;
  el('figure').innerHTML=muxSvg(el('which').value);
  el('status').textContent='請執行目前設定。';
 };
 el('settings').onchange=show;
 el('settings').onsubmit=async ev=>{
  ev.preventDefault();show();
  const which=el('which').value,[a,b,s]=['a','b','s'].map(k=>+el(k).checked), token=revision;
  const deck=muxDeck(which,{a,b,s});
  el('status').textContent='正在模擬目前接線…';
  try{
   const d=readMux(await simulate(deck));
   if(token!==revision)return;
   result=deck;el('deck').disabled=false;
   const y=measure(d).toFixed(3), f=k=>measure(d,'v('+k+')').toFixed(3)+' V';
   const nodes=which==='static'?'未短接：N1 的上／下節點 '+f('n1p')+'／'+f('n1n')+'，N2 的上／下節點 '+f('n2p')+'／'+f('n2n')+'。':'短接後：N1 '+f('n1')+'，N2 '+f('n2')+'。';
   el('status').textContent='0.75 ns：Ȳ＝'+y+' V，S＝'+s+'。'+nodes;
  }catch(e){if(token===revision)el('status').textContent='模擬未完成：'+e.message;}
 };
 el('deck').onclick=()=>{if(result)download('a5-mux49-'+el('which').value+'.cir',result,'text/plain');};
 el('svg').onclick=()=>download('a5-mux49-'+el('which').value+'.svg',muxSvg(el('which').value),'image/svg+xml');
 show();
 return {open(params){const w=params?.get('case');if(cases.includes(w))el('which').value=w;show();root.open=true;}};
}
