import {cplProject,cplMeasure,cplSvg} from './cpl19-model.mjs';
export function mountCpl(host,params){
 const state={a:+(params.get('a')!=='0'),b:+(params.get('b')==='1'),s:+(params.get('s')!=='0'),restore:params.get('restore')!=='0'};
 host.innerHTML='<summary>互補式傳輸電晶體邏輯（CPL）</summary><div data-controls></div><div data-figure></div><p data-read aria-live="polite"></p><button type="button" data-deck disabled>下載本次 ngspice 網表</button>';
 const q=k=>host.querySelector('[data-'+k+']');
 let token=0,deck;
 async function draw(){
  const id=++token,p=cplProject(state);
  q('figure').innerHTML=cplSvg(p);q('read').textContent='選 '+(state.s?'A / A′':'B / B′')+'，模擬中。';q('deck').disabled=true;deck=null;
  try{
   const r=await cplMeasure(p);if(id!==token)return;
   const v=r.sample;
   q('read').textContent='0.8 ns：X／X′ = '+v['v(x)'].toFixed(3)+'／'+v['v(xb)'].toFixed(3)+' V；Y／Y′ = '+v['v(y)'].toFixed(3)+'／'+v['v(yb)'].toFixed(3)+' V。';
   deck=r.deck;q('deck').disabled=false;
  }catch(e){if(id===token)q('read').textContent='模擬未完成：'+String(e.message||e);}
 }
 for(const [k,l] of Object.entries({s:'S',a:'A',b:'B',restore:'交叉 PMOS 上拉'})){
  const label=document.createElement('label'),x=document.createElement('input');x.type='checkbox';x.checked=Boolean(state[k]);
  x.onchange=()=>{state[k]=k==='restore'?x.checked:Number(x.checked);draw();};label.append(x,' '+l+'　');q('controls').append(label);
 }
 q('deck').onclick=()=>{if(!deck)return;const url=URL.createObjectURL(new Blob([deck],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='a5-p19-cpl.cir';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return draw();
}
const params=new URLSearchParams(location.search);
if(params.get('example')==='a5-cpl'){const host=document.getElementById('cpl19-example');if(host){host.open=true;mountCpl(host,params);}}
