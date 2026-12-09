const ids=['甲1','乙1','乙2','乙3'];
const events={star:[0,1],moon:[2,3],solo:[0]};
const label={star:'星星',moon:'月亮',solo:'甲1'};
const rows={pooled:[3,3,3,3],box:[6,2,2,2]};
const names={pooled:'四張合抽',box:'先公平選盒'};
export function fraction(n,d){if(!Number.isInteger(n)||!Number.isInteger(d)||d<1||n<0)throw RangeError('invalid fraction');let x=n,y=d;while(y)[x,y]=[y,x%y];return d/x===1?String(n/x):n/x+'/'+d/x;}
export function view(event){
 if(!Object.hasOwn(events,event))throw RangeError('unknown event');
 const selected=events[event];
 return Object.entries(rows).map(([mode,counts])=>{
  const total=selected.reduce((a,i)=>a+counts[i],0);
  return {mode,name:names[mode],total,frac:fraction(total,12),label:label[event],cards:ids.map((id,i)=>({id,n:counts[i],selected:selected.includes(i)}))};
 });
}
export function mount(d){
 const $=x=>d.getElementById(x),[lab,form,status,revealed,select,charts,comparison,again]=['lab','predict-form','status','revealed','event','rulers','comparison','again'].map($);
 if(!lab||!form||!status||!revealed||!select||!charts||!comparison||!again)return;
 const radio=()=>form.querySelector('input:checked');
 const make=(tag,txt,cls)=>{const e=d.createElement(tag);if(txt)e.textContent=txt;if(cls)e.className=cls;return e;};
 function clear(msg){revealed.hidden=true;charts.replaceChildren();comparison.textContent='';select.value='star';status.textContent=msg;}
 function draw(){
  const result=view(select.value);
  charts.replaceChildren(make('p','每把尺共 12 格；寬度表示卡片分到的機會。底線標出這次要加的卡。','guide'));
  for(const a of result){
   const r=make('div',null,'ruler'),bar=make('div',null,'strip');bar.setAttribute('role','img');
   bar.setAttribute('aria-label',a.name+'：'+a.cards.map(x=>x.id+' 佔 '+x.n+' 格'+(x.selected?'（計入）':'')).join('，'));
   a.cards.forEach(x=>{const node=make('span',null,'segment'+(x.selected?' selected':''));node.style.setProperty('--cells',x.n);node.append(make('b',x.id),make('small',x.n+'格'));bar.append(node);});
   r.append(make('h4',a.name),bar,make('p','計入 '+a.cards.filter(x=>x.selected).map(x=>x.id).join('、')+'：'+a.total+'/12 = '+a.frac+'。'));charts.append(r);
  }
  const [p,b]=result;comparison.textContent='比較'+p.label+'：'+(p.total>b.total?p.name:b.name)+'較容易，因為 '+Math.max(p.total,b.total)+' 格大於 '+Math.min(p.total,b.total)+' 格。';
 }
 form.addEventListener('submit',e=>{e.preventDefault();const chosen=radio()?.value;if(!chosen){status.textContent='請先選一個預測，再按核對。';form.querySelector('input').focus();return;}select.value='star';draw();revealed.hidden=false;
 status.textContent=chosen==='box'?'你選了先公平選盒。在下面找出甲1 多分到的機會。':chosen==='same'?'你預測一樣。看看同一張甲1 在兩把尺上是否一樣長。':'你選了四張合抽。把甲1 和乙1 所佔的兩段加起來，再比較。';});
 form.addEventListener('change',()=>clear('已選擇新的預測，請按核對。'));
 select.addEventListener('change',draw);again.addEventListener('click',()=>{form.reset();clear('已重新開始。哪一種抽法比較容易得到星星？');form.querySelector('input').focus();});
 lab.hidden=false;
}
if(typeof document!=='undefined')mount(document);
