import {build,figure,measure} from './p18-drive.mjs';
const host=document.getElementById('p18-drive-example');
export function mountDrive(host,params){
 const read=(key,fallback)=>params.has(key)?+(params.get(key)==='1'):fallback;
 const state={s1:read('s1',0),s2:read('s2',1),a:read('a',1),b:read('b',0)};
 host.innerHTML='<summary>傳輸電晶體函數｜A5 第 5-18 頁</summary><p>切換選擇位及資料電位。圖上標「開」的支路都接向 F；同一來源走兩條支路仍是同一個來源。</p><div data-setup aria-label="電路輸入"></div><div data-diagram></div><p data-status aria-live="polite"></p><button type="button" data-deck disabled>下載本次 ngspice 網表</button>';
 const controls=host.querySelector('[data-setup]'), diag=host.querySelector('[data-diagram]'), status=host.querySelector('[data-status]'), button=host.querySelector('[data-deck]');
 const f={s1:'S₁',s2:'S₂',a:'A',b:'B'};
 let run=0, deck;
 async function draw(){
  const serial=++run, m=build(state);
  diag.innerHTML=figure(m);
  const source=m.driven.map(n=>n==='0'?'GND':n.toUpperCase()).join('、');
  status.textContent='F 接 '+source+'。正在計算電位。'; deck=null;button.disabled=true;
  try{
   const r=await measure(m);
   if(serial!==run)return;
   deck=r.deck; button.disabled=false;
   status.textContent='F 接 '+source+'；0.8 ns 取樣：'+r.point.toFixed(3)+' V（1.8 V、20 fF 示範模型）。';
  }catch(e){if(serial===run)status.textContent='F 接 '+source+'；模擬未完成：'+String(e.message||e);}
 }
 for(const [k,title] of Object.entries(f)){
  const l=document.createElement('label'), input=document.createElement('select');
  l.style.marginRight='1rem';l.append(title+' ');input.innerHTML='<option value="0">0</option><option value="1">1</option>';input.value=String(state[k]);input.onchange=()=>{state[k]=Number(input.value);draw();};l.append(input);controls.append(l);
 }
 button.onclick=()=>{if(!deck)return;const url=URL.createObjectURL(new Blob([deck],{type:'text/plain'}));const a=document.createElement('a');a.href=url;a.download='a5-p18-pass-function.cir';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return draw();
}
const params=new URLSearchParams(location.search);
if(host&&params.get('example')==='p18-drive'){host.open=true;mountDrive(host,params);}
