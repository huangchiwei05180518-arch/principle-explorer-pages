import {p20CarryProject,p20CarrySvg,measureP20Carry} from './p20-carry-model.mjs';
export function mountCarry(host,params) {
 const state=Object.fromEntries(['a','b','c'].map(k=>[k,Number(params.has(k) ? params.get(k)==='1' : k!=='b')]));
 host.innerHTML='<summary>CPL 全加器｜進位支路</summary><div data-controls></div><div data-figure></div><p data-read aria-live="polite"></p><button type="button" data-svg>匯出目前進位圖 SVG</button> <button type="button" data-download disabled>下載本次 ngspice 網表</button>';
 const el=k=>host.querySelector('[data-'+k+']');let seq=0,deck;
 const v=n=>(Math.abs(n)<.0005?0:n).toFixed(3);
 async function draw(){
  const serial=++seq,p=p20CarryProject(state.a,state.b,state.c);deck=null;el('download').disabled=true;
  el('figure').innerHTML=p20CarrySvg(p);el('read').textContent='正在模擬進位支路（本例不包含和位元）。';
  try{const r=await measureP20Carry(p);if(serial!==seq)return;deck=r.deck;el('download').disabled=false;
   el('read').textContent='0.8 ns：'+['cl','cr','co','cob'].map((n,i)=>['左反相器前','右反相器前','Cₒ','Cₒ′'][i]+'＝'+v(r.sample['v('+n+')'])+' V').join('；')+'。';
  }catch(e){if(serial===seq)el('read').textContent='模擬未完成：'+String(e.message||e);}
 }
 for(const k of ['a','b','c']){const l=document.createElement('label'),x=document.createElement('input');x.type='checkbox';x.checked=Boolean(state[k]);x.onchange=()=>{state[k]=Number(x.checked);draw();};l.append(x,' '+k.toUpperCase()+'　');el('controls').append(l);}
 el('svg').onclick=()=>{const p=p20CarryProject(state.a,state.b,state.c),href=URL.createObjectURL(new Blob([p20CarrySvg(p)],{type:'image/svg+xml'})),a=document.createElement('a');a.href=href;a.download='a5-fig4-cpl-carry.svg';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);};
 el('download').onclick=()=>{if(!deck)return;const href=URL.createObjectURL(new Blob([deck],{type:'text/plain'})),a=document.createElement('a');a.href=href;a.download='a5-fig4-cpl-carry.cir';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);};
 return draw();
}
const params=new URLSearchParams(location.search);
if(params.get('example')==='a5-cpl-carry'){const host=document.getElementById('cpl-carry-example');if(host){host.open=true;mountCarry(host,params);}}
