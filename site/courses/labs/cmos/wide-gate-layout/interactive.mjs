import {models,draw} from './layout.mjs';
const form=document.querySelector('form');const urls={};
function update(){
 const layers=Object.fromEntries([...form.elements].map(el=>[el.name,el.checked]));
 for(const id of Object.keys(models)){
  if(urls[id])URL.revokeObjectURL(urls[id]);
  const url=urls[id]=URL.createObjectURL(new Blob([draw(id,layers)],{type:'image/svg+xml'}));
  const img=document.createElement('img');img.src=url;img.alt=models[id].title+'；'+models[id].drain;img.width=358;img.height=269;
  const a=document.createElement('a');a.textContent='匯出 '+models[id].title+' SVG';a.href=url;a.download='wide-'+id+'.svg';
  const f=document.createElement('figcaption');f.append(a);document.getElementById(id).replaceChildren(img,f);
 }
}
form.addEventListener('change',update);update();
