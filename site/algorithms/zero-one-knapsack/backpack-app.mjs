import {items,fill,cell} from './backpack-model.mjs';
const id=x=>document.getElementById(x),lab=id('pack-lab'),prefix=id('pack-prefix'),cap=id('pack-cap'),prev=id('pack-prev'),next=id('pack-next');
const B=fill(items,7);let step=0;
function render(){
  const i=Number(prefix.value),c=Number(cap.value),{j,skip,fits,take,best,selected}=cell(B,items,i,c),read=id('pack-status');
  const no='B('+(i-1)+', '+c+') = '+skip+' 點。';
  const yes=fits?j.v+' + B('+(i-1)+', '+(c-j.w)+') = '+j.v+' + '+B[i-1][c-j.w]+' = '+take+' 點。':j.name+'重 '+j.w+' 公斤，超過容量 '+c+' 公斤，不能拿。';
  prev.setAttribute('aria-disabled',String(step===0));next.setAttribute('aria-disabled',String(step===2));
  id('pack-pair').hidden=step===0;
  id('pack-skip').textContent=step?no:'';id('pack-take').textContent=step?yes:'';
  let s='第 '+step+' / 2 步。B('+i+', '+c+')：';
  if(step===0)s+='先猜最後一盒'+j.name+'要不要拿？這一盒重 '+j.w+' 公斤、值 '+j.v+' 點。';
  else if(step===1)s+='不拿可得 '+skip+' 點；'+(fits?'拿可得 '+take+' 點。':'這盒過重，不能拿。')+'請比較兩支。';
  else s+=(fits?(take>skip?'拿'+j.name+'較好。':take===skip?'兩支平手，這裡選不拿。':'不拿'+j.name+'較好。'):'只能略過'+j.name+'。')+'最佳值為 '+best+' 點。這份清單：'+(selected.map(x=>x.name).join('、')||'空背包')+'，總重 '+selected.reduce((s,x)=>s+x.w,0)+' 公斤。';
  read.textContent=s;
}
const reset=()=>{step=0;render()};
prefix.addEventListener('change',reset);cap.addEventListener('change',reset);
prev.addEventListener('click',()=>{if(step>0){step--;render();}});next.addEventListener('click',()=>{if(step<2){step++;render();}});
reset();lab.hidden=false;
