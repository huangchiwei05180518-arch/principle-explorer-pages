import {p20SumProject,p20SumSvg,measureP20Sum} from './p20-sum-model.mjs';
export function mountSum(host,params) {
 const state=Object.fromEntries(['a','b','c'].map(k=>[k,+(params.get(k)!=='0')]));
 host.innerHTML='<summary>CPL 全加器｜和位元支路</summary><div data-controls></div><div data-figure></div><p data-read aria-live="polite"></p><button type="button" data-download disabled>下載本次 ngspice 網表</button>';
 const el=k=>host.querySelector('[data-'+k+']');let seq=0,deck;
 const v=n=>(Math.abs(n)<.0005?0:n).toFixed(3);
 async function draw(){
  const serial=++seq,p=p20SumProject(state.a,state.b,state.c);deck=null;el('download').disabled=true;
  el('figure').innerHTML=p20SumSvg(p);el('read').textContent='正在模擬和位元支路（本例沒有進位輸出）。';
  try{const r=await measureP20Sum(p);if(serial!==seq)return;deck=r.deck;el('download').disabled=false;
   el('read').textContent='0.8 ns：'+['l','r','s','sb'].map((n,i)=>['L','R','S','S′'][i]+'＝'+v(r.sample['v('+n+')'])+' V').join('；')+'。';
  }catch(e){if(serial===seq)el('read').textContent='模擬未完成：'+String(e.message||e);}
 }
 for(const k of ['a','b','c']){const l=document.createElement('label'),x=document.createElement('input');x.type='checkbox';x.checked=Boolean(state[k]);x.onchange=()=>{state[k]=Number(x.checked);draw();};l.append(x,' '+k.toUpperCase()+'　');el('controls').append(l);}
 el('download').onclick=()=>{if(!deck)return;const href=URL.createObjectURL(new Blob([deck],{type:'text/plain'})),a=document.createElement('a');a.href=href;a.download='a5-fig4-cpl-sum.cir';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);};
 return draw();
}
const params=new URLSearchParams(location.search);
if(params.get('example')==='a5-cpl-sum'){const host=document.getElementById('cpl-sum-example');if(host){host.open=true;mountSum(host,params);}}
