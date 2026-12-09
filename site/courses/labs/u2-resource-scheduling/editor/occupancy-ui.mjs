import {defaults,occupancy,occupancySvg} from './occupancy.mjs';
const form=document.getElementById('occupancy-form'),fields=Object.keys(defaults),params=new URLSearchParams(location.search);
const $=id=>document.getElementById(id);
const read=()=>Object.fromEntries(fields.map(k=>[k,$('occ-'+k).valueAsNumber]));
const write=s=>fields.forEach(k=>{$('occ-'+k).value=s[k];});
let svg=null;
function render(s,sync=true){
 const target=$('occupancy-figure'),status=$('occupancy-status'),download=$('occupancy-download');
 try{
  const result=occupancy(s);
  if(result.length>16)throw Error('一次最多比較 16 個候選開始拍。');
  svg=occupancySvg(s);
  target.innerHTML=svg;
  const graphic=target.querySelector('svg');
  graphic.style.width=graphic.viewBox.baseVal.width+'px';
  const hits=result.filter(o=>o.occupied).map(o=>o.start);
  status.textContent=hits.length?'第 '+s.sample+' 拍會被占用的開始拍：'+hits.join('、')+'。':'沒有候選開始拍會占用第 '+s.sample+' 拍。';
  download.disabled=false;
  if(sync){
   const u=new URL(location.href);
   for(const k of fields)u.searchParams.set(k,s[k]);
   history.replaceState(null,'',u);
  }
 }catch(e){
  svg=null;download.disabled=true;target.replaceChildren();status.textContent=e.message;
 }
}
let initial=Object.fromEntries(fields.map(k=>[k,params.has(k)?Number(params.get(k)):defaults[k]]));
try{if(occupancy(initial).length>16)initial=defaults;}catch{initial=defaults;}
write(initial);render(initial,false);
form.addEventListener('submit',e=>{e.preventDefault();render(read());});
$('occupancy-reset').onclick=()=>{write(defaults);render(defaults);};
$('occupancy-download').onclick=()=>{
 if(!svg)return;
 const u=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
 const a=document.createElement('a');a.href=u;a.download='l11-occupancy.svg';a.click();
 setTimeout(()=>URL.revokeObjectURL(u),1000);
};
