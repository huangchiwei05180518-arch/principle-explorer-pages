import {fig3aProject,fig3aSvg,measureFig3a} from './fig3a-model.mjs?v=fig3a-4';
const volts=v=>(Math.abs(v)<.0005?0:v).toFixed(3);
export function mountFig3a(host,params){
 const requested=params.get('kind');
 let kind=['or','xor','mux'].includes(requested)?requested:'and',a=+(params.get('a')==='1'),b=+(params.get('b')!=='0'),c=+(params.get('c')!=='0'),ver=0,out;
 host.innerHTML='<summary>CPL｜兩輸入邏輯與互補多工器</summary><div data-controls></div><div data-figure></div><p data-read aria-live="polite"></p><button type="button" data-deck disabled>下載本次 ngspice 網表</button><button type="button" data-json>下載電晶體專案 JSON</button>';
 const q=k=>host.querySelector('[data-'+k+']');
 function download(name,body){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([body],{type:'text/plain'}));
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 async function draw(){
  const token=++ver,p=fig3aProject(kind,a,b,c);
  q('figure').innerHTML=fig3aSvg(p);q('read').textContent='模擬目前原始輸出…';out=null;q('deck').disabled=true;
  try{const r=await measureFig3a(p);if(token!==ver)return;
   out=r.deck;q('deck').disabled=false;q('read').textContent='0.8 ns：X＝'+volts(r.sample['v(x)'])+' V；X′＝'+volts(r.sample['v(xb)'])+' V（原始輸出，尚未緩衝）。';
  }catch(e){if(token===ver)q('read').textContent='模擬未完成：'+String(e.message||e);}
 }
 const sel=document.createElement('select'), labels={},sync=()=>{if(labels.c)labels.c.hidden=kind!=='mux';};sel.setAttribute('aria-label','CPL 模組');sel.innerHTML='<option value="and">AND／NAND</option><option value="or">OR／NOR</option><option value="xor">XOR／XNOR</option><option value="mux">互補多工器</option>';sel.value=kind;sel.onchange=()=>{kind=sel.value;sync();draw();};q('controls').append(sel);
 for(const [name,v,set] of [['A',a,x=>a=x],['B',b,x=>b=x],['C',c,x=>c=x]]){
  const l=document.createElement('label'),x=document.createElement('input');x.type='checkbox';x.checked=Boolean(v);x.onchange=()=>{set(Number(x.checked));draw();};l.append(x,' '+name+'　');q('controls').append(l);labels[name.toLowerCase()]=l;
 }
 q('deck').onclick=()=>{if(out)download('a5-fig3a-'+kind+'.cir',out);};
 q('json').onclick=()=>download('a5-fig3a-'+kind+'.json',JSON.stringify(fig3aProject(kind,a,b,c),null,2)+'\n');
 sync();return draw();
}
const p=new URLSearchParams(location.search);
if(p.get('example')==='a5-fig3a'){const host=document.getElementById('fig3a-example');if(host){host.open=true;mountFig3a(host,p);}}
