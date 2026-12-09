'use strict';
const ValenceLab=(()=>{
 const atoms={Si:{zh:'矽',z:14},P:{zh:'磷',z:15},S:{zh:'硫',z:16},Cl:{zh:'氯',z:17},Ar:{zh:'氬',z:18}};
 const states={'empty':[],'up':[1],'down':[-1],'pair':[1,-1],'upup':[1,1],'downdown':[-1,-1]};
 function assess(n,slots){
  if(!Number.isInteger(n)||n<0||n>6||slots.length!==3||slots.some(x=>!Object.hasOwn(states,x)))return ['invalid','輸入範圍不符。'];
  const rows=slots.map(x=>states[x]), electrons=rows.flat();
  if(rows.some(a=>a.length===2&&a[0]===a[1]))return ['pauli','先看同一格：兩個相同自旋不能放進同一空間軌域，違反泡利原理。先改這一格，再檢查電子總數。'];
  if(electrons.length!==n)return ['count','電子數還沒對上。你放了 '+electrons.length+' 顆，本題這排需要 '+n+' 顆。先扣掉 [Ne] 與 3s² 的電子，再檢查 3p。'];
  const singles=rows.filter(a=>a.length===1).map(a=>a[0]),ideal=Math.min(n,6-n);
  if(singles.length!==ideal)return ['paired','電子數與泡利都通過；但空格還在就提前配對了。以三個等能軌域的基態來說，應有 '+ideal+' 顆未配對。'];
  if(new Set(singles).size>1)return ['parallel','電子總數、單佔格數均正確；這裡要畫洪德規則下自旋取平行的代表格圖，把單佔格的箭頭畫成同向。'];
  return ['correct','符合基態代表格圖：3p 共 '+n+' 顆，'+singles.length+' 顆未配對，'+(n-singles.length)/2+' 對。格的位置可以互換，整排等價反向也可以。'];
 }
 if(typeof document!=='undefined'){
  const $=x=>document.getElementById(x),spec=$('atom'),result=$('verdict'),wrap=$('slots');
  let fields=[]; const opts={empty:'空',up:'↑',down:'↓',pair:'↑↓',upup:'↑↑',downdown:'↓↓'};
  for(let i=0;i<3;i++){
   const block=document.createElement('div'),l=document.createElement('label'),f=document.createElement('select');f.id='p-slot-'+(i+1);l.htmlFor=f.id;l.textContent='3p 格 '+(i+1);
   for(const [key,symbol] of Object.entries(opts)){const o=document.createElement('option');o.value=key;o.textContent=symbol;const names={empty:'空',up:'自旋向上',down:'自旋向下',pair:'一上一下',upup:'兩個向上',downdown:'兩個向下'};o.setAttribute('aria-label',names[key]);f.append(o)}
   f.addEventListener('change',()=>{result.textContent=''});block.append(l,f);wrap.append(block);fields.push(f);
  }
  function reset(){fields.forEach(f=>f.value='empty');result.textContent=''}
  function show(){const a=atoms[spec.value],n=a.z-12;$('config').textContent=a.zh+' '+spec.value+'，Z = '+a.z+'。中性原子共 '+a.z+' 顆；[Ne] 有 10 顆，3s² 有 2 顆，所以 3p 要放 '+n+' 顆。';reset()}
  spec.addEventListener('change',show);$('empty').addEventListener('click',reset);$('validate').addEventListener('click',()=>{result.textContent=assess(atoms[spec.value].z-12,fields.map(f=>f.value))[1]});show();$('orb-controls').hidden=false;
 }
 return {assess,atoms,states};
})();
if(typeof module==='object'&&module.exports)module.exports=ValenceLab;
