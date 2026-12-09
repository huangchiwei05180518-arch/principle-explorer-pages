import {inspect,render} from './layout-model.mjs';
const ids=['a','b'],form=document.querySelector('form'), urls=new Map();
function redraw(){
 const active=Object.fromEntries([...form.querySelectorAll('input')].map(input=>[input.name,input.checked]));
 for(const k of ids){
  if(urls.has(k))URL.revokeObjectURL(urls.get(k));
  const url=URL.createObjectURL(new Blob([render(k,active)],{type:'image/svg+xml'}));urls.set(k,url);
  const fig=document.getElementById(k),img=document.createElement('img'),a=document.createElement('a'),caption=document.createElement('figcaption');
  const i=inspect(k);img.src=url;img.width=352;img.height=267;
  img.alt=k==='a'?'同一條閘極左右各有兩個接點，上下分開。':'同一條閘極左右各有一個接點，分別在左下、右上。';
  caption.textContent='左端 '+i.left+' 個接點；右端 '+i.right+' 個接點。';
  a.href=url;a.download='contact-'+k+'.svg';a.textContent='匯出 ('+k+') 版圖 SVG';
  fig.replaceChildren(img,caption,a);
 }
}
form.addEventListener('change',redraw);redraw();
