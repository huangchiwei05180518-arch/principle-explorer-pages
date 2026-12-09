export const mods=[3n,4n,5n],start=[2n,1n,3n],names=['甲','乙','丙'];
const mod=(x,m)=>(x%m+m)%m;
export function parseDelta(raw){const t=String(raw).normalize('NFKC').trim().replace(/^−/,'-');return /^[+-]?\d{1,30}$/.test(t)?BigInt(t):null}
export function probe(target,raw){const delta=parseDelta(raw);if(delta===null)return null;
 const rows=mods.map((m,i)=>{const change=mod(delta,m),expected=i===target?1n:0n;return {name:names[i],m,before:start[i],after:mod(start[i]+change,m),change,expected,match:change===expected}});
 return {rows,ok:rows.every(r=>r.match)}}
export function explain(target,r){if(r===null)return '請填一個整數步長，可含正負號，最多 30 位數。';
 const t=r.rows[target],leak=r.rows.find((e,i)=>i!==target&&!e.match);
 if(leak)return leak.name+'盤也動了：步長除以 '+leak.m+' 餘 '+leak.change+'，不是 0。先讓另外兩盤都留在原位。';
 if(!t.match)return '另外兩盤守住了，但'+t.name+'盤的步長除以 '+t.m+' 餘 '+t.change+'，要餘 1 才是只多一格。';
 return '成立：'+t.name+'盤由 '+t.before+' 到 '+t.after+'，另外兩盤不動。這個步長再加減 60，效果都相同。'}
if(typeof document!=='undefined'){
 const $=id=>document.getElementById(id),target=$('target'),input=$('delta');
 const clear=()=>{$('observed').hidden=true;$('displays').replaceChildren();$('feedback').textContent=''};
 function setup(){clear();input.value='';const j=Number(target.value),aim=start.map((a,i)=>i===j?mod(a+1n,mods[i]):a);$('goal').textContent='從（'+start.join('，')+'）出發，目標是（'+aim.join('，')+'）。'}
 input.addEventListener('input',clear);target.addEventListener('change',setup);$('reset').addEventListener('click',()=>{setup();input.focus()});
 $('experiment').addEventListener('submit',e=>{e.preventDefault();clear();const j=Number(target.value),r=probe(j,input.value);$('feedback').textContent=explain(j,r);if(!r){input.focus();return}
 for(const p of r.rows){const card=document.createElement('div'),label=document.createElement('b'),value=document.createElement('strong'),note=document.createElement('span');
 label.textContent=p.name+'｜模 '+p.m;value.textContent=p.before+' → '+p.after;note.textContent='步長餘 '+p.change+'；'+(p.match?'符合':'不符');card.className=p.match?'match':'miss';card.append(label,value,note);$('displays').append(card)}
 $('observed').hidden=false;});setup();$('paper').hidden=true;$('bench').hidden=false;
}
