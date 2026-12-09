import {divides,orderInfo} from './model.mjs';
const values=[1,2,3,4,6,12],positions={1:[210,360],2:[110,260],3:[310,260],4:[110,150],6:[310,150],12:[210,45]};
const box=document.querySelector('#elements'),sa=document.querySelector('#a'),sb=document.querySelector('#b'),svg=document.querySelector('#diagram');
const fmt=a=>a.length?'{'+a.join('、')+'}':'不存在';
for(const x of values){const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.value=x;c.checked=true;c.addEventListener('change',render);l.append(c,document.createTextNode(String(x)));box.append(l);}
function render(){
 const A=[...box.querySelectorAll('input:checked')].map(c=>Number(c.value));
 const old=[sa.value||'4',sb.value||'6'];
 [sa,sb].forEach((s,i)=>{s.replaceChildren(...A.map(x=>new Option(x,x)));s.value=A.includes(Number(old[i]))?old[i]:String(A[Math.min(i,A.length-1)]??'');s.disabled=!A.length;});
 const pair=A.length?[Number(sa.value),Number(sb.value)]:[],info=orderInfo(A,divides,pair);
 svg.replaceChildren();
 const ns='http://www.w3.org/2000/svg';
 for(const [a,b] of info.covers){const l=document.createElementNS(ns,'line');const [x1,y1]=positions[a],[x2,y2]=positions[b];for(const[k,v]of Object.entries({x1,y1,x2,y2,stroke:'#17685f','stroke-width':3}))l.setAttribute(k,v);svg.append(l);}
 for(const x of A){const [cx,cy]=positions[x],c=document.createElementNS(ns,'circle'),t=document.createElementNS(ns,'text');for(const[k,v]of Object.entries({cx,cy,r:25,fill:pair.includes(x)?'#ffedc9':'#fff',stroke:'#17685f','stroke-width':2}))c.setAttribute(k,v);for(const[k,v]of Object.entries({x:cx,y:cy+8,'text-anchor':'middle','font-size':25,fill:'#193f39'}))t.setAttribute(k,v);t.textContent=x;svg.append(c,t);}
 document.querySelector('#pair-status').textContent=!A.length?'目前為空集合，請勾選元素再比較。':pair[0]===pair[1]?'兩次選到同一元素：自反配對成立。':divides(...pair)?pair[0]+' 整除 '+pair[1]+'，兩者可比較。':divides(pair[1],pair[0])?pair[1]+' 整除 '+pair[0]+'，兩者可比較。':pair.join(' 與 ')+' 互不整除，不可比較。';
 const result=document.querySelector('#result');result.replaceChildren();
 const rows=[['極小元素',info.minimal],['最小元素',info.least],['極大元素',info.maximal],['最大元素',info.greatest]];
 if(A.length)rows.push(['所選元素的共同下界',info.lower],['最大下界',info.glb],['所選元素的共同上界',info.upper],['最小上界',info.lub]);
 for(const [name,v] of rows){const p=document.createElement('p');p.textContent=name+'：'+fmt(v);result.append(p);}
 const p=document.createElement('p');p.textContent='向上覆蓋線：'+(info.covers.map(([a,b])=>a+' → '+b).join('；')||'無');result.append(p);
}
sa.addEventListener('change',render);sb.addEventListener('change',render);
document.querySelector('#all').addEventListener('click',()=>{box.querySelectorAll('input').forEach(c=>c.checked=true);render();});
document.querySelector('#middle').addEventListener('click',()=>{box.querySelectorAll('input').forEach(c=>c.checked=[2,3,4,6].includes(Number(c.value)));render();});
render();
