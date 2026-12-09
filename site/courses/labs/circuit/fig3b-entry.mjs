import {fig3bProject,fig3bSvg,branchesFig3b,measureFig3b} from './fig3b-model.mjs?v=fig3b-3';
const volts=x=>(Math.abs(x)<.0005?0:x).toFixed(3);
export function mountFig3b(host,params){
 const state={kind:['or','xor'].includes(params.get('kind'))?params.get('kind'):'and',a:+(params.get('a')==='1'),b:+(params.get('b')==='1'),c:+(params.get('c')!=='0')};
 host.innerHTML='<summary>三輸入 CPL｜互補邏輯</summary><div data-controls></div><div data-figure></div><p data-read aria-live="polite"></p><button type="button" data-deck disabled>下載本次 ngspice 網表</button><button type="button" data-json>下載電晶體專案 JSON</button>';
 const el=k=>host.querySelector('[data-'+k+']');
 let serial=0,deck;
 function download(f,body){const a=document.createElement('a'),href=URL.createObjectURL(new Blob([body],{type:'text/plain'}));a.href=href;a.download=f;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);}
 async function draw(){
  const id=++serial,p=fig3bProject(state.kind,state.a,state.b,state.c);
  el('figure').innerHTML=fig3bSvg(p);deck=null;el('deck').disabled=true;
  const isXor=state.kind==='xor',on=isXor?[]:branchesFig3b(p).filter(q=>q.active);
  const note=isXor?'原始輸出左 L＝XNOR、右 R＝XOR。':'X 選通 '+on.filter(q=>q.rail==='x').length+' 路；X′ 選通 '+on.filter(q=>q.rail==='xb').length+' 路。';
  el('read').textContent=note+' 正在模擬。';
  try{
   const r=await measureFig3b(p);if(serial!==id)return;
   deck=r.deck;el('deck').disabled=false;el('read').textContent=note+' 0.8 ns 取樣：'+(isXor?
    ['t','tb','l','r'].map((net,i)=>['T','T′','L','R'][i]+'＝'+volts(r.sample['v('+net+')'])+' V').join('；'):
    'X＝'+volts(r.sample['v(x)'])+' V；X′＝'+volts(r.sample['v(xb)'])+' V')+'（未緩衝）。';
  }catch(e){if(serial===id)el('read').textContent=note+' 模擬未完成：'+(e.message||e);}
 }
 const s=document.createElement('select');s.setAttribute('aria-label','三輸入 CPL 模組');s.innerHTML='<option value="and">AND／NAND</option><option value="or">OR／NOR</option><option value="xor">XOR／XNOR</option>';s.value=state.kind;s.onchange=()=>{state.kind=s.value;draw();};el('controls').append(s);
 for(const key of ['a','b','c']){
  const l=document.createElement('label'),x=document.createElement('input');x.type='checkbox';x.checked=Boolean(state[key]);
  x.onchange=()=>{state[key]=Number(x.checked);draw();};l.append(x,' '+key.toUpperCase()+'　');el('controls').append(l);
 }
 el('deck').onclick=()=>{if(deck)download('a5-fig3b-'+state.kind+'.cir',deck);};
 el('json').onclick=()=>download('a5-fig3b-'+state.kind+'.json',JSON.stringify(fig3bProject(state.kind,state.a,state.b,state.c),null,2)+'\n');
 return draw();
}
const params=new URLSearchParams(location.search);
if(params.get('example')==='a5-fig3b'){const host=document.getElementById('fig3b-example');if(host){host.open=true;mountFig3b(host,params);}}
