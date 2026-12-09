import {analyze} from './model.mjs';
const names=['甲','乙','丙'],pairs=new Set(),grid=document.querySelector('#matrix'),feedback=document.querySelector('#feedback'),classResult=document.querySelector('#classResult');
const key=(a,b)=>`${a},${b}`;
function invalidate(){feedback.textContent='配對已修改，請重新檢查。';classResult.replaceChildren();}
function draw(){grid.replaceChildren();for(let a=0;a<3;a++){const tr=document.createElement('tr'),th=document.createElement('th');th.scope='row';th.textContent=names[a];tr.append(th);for(let b=0;b<3;b++){const td=document.createElement('td'),btn=document.createElement('button');btn.type='button';btn.textContent=pairs.has(key(a,b))?'有':'無';btn.setAttribute('aria-label',`配對 ${names[a]} 到 ${names[b]}`);btn.setAttribute('aria-pressed',String(pairs.has(key(a,b))));btn.onclick=()=>{const k=key(a,b);pairs.has(k)?pairs.delete(k):pairs.add(k);btn.textContent=pairs.has(k)?'有':'無';btn.setAttribute('aria-pressed',String(pairs.has(k)));invalidate();};td.append(btn);tr.append(td);}grid.append(tr);}}
function preset(test){pairs.clear();for(let a=0;a<3;a++)for(let b=0;b<3;b++)if(test(a,b))pairs.add(key(a,b));draw();invalidate();}
document.querySelector('#same').onclick=()=>preset((a,b)=>a===b||(a<2&&b<2));
document.querySelector('#broken').onclick=()=>preset((a,b)=>Math.abs(a-b)<=1);
document.querySelector('#empty').onclick=()=>preset(()=>false);
document.querySelector('#inspect').onclick=()=>{
 const r=analyze(3,(a,b)=>pairs.has(key(a,b)));feedback.replaceChildren();
 const ul=document.createElement('ul');
 const labels={reflexive:'自反性',symmetric:'對稱性',transitive:'傳遞性'};
 for(const [prop,w] of Object.entries(r.failures)){const li=document.createElement('li');let msg='成立：已核對固定集合的所有情形。';if(w){const [a,b,c]=w.map(i=>names[i]);msg=prop==='reflexive'?`不成立：缺少 (${a},${a})。`:prop==='symmetric'?`不成立：有 (${a},${b})，卻沒有 (${b},${a})。`:`不成立：有 (${a},${b}) 和 (${b},${c})，卻沒有 (${a},${c})。`;}li.textContent=`${labels[prop]}${msg}`;ul.append(li);}feedback.append(ul);
 classResult.textContent=r.equivalent?`這是等價關係。不同等價類：${r.classes.map(g=>'{'+g.map(i=>names[i]).join('、')+'}').join('；')}。`:'不是等價關係，因此不把相關元素集合當成等價類分割。';
};
preset((a,b)=>a===b||(a<2&&b<2));feedback.textContent='已載入同名例子，尚未檢查。';
