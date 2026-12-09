const checkpoints=[3,4,6,12];
const machines=[{id:'甲',base:3},{id:'乙',base:5}];
export function receipt(base,t) {
 if(![3,5].includes(base)||!checkpoints.includes(t))throw new RangeError('invalid inspection');
 let value=1;const returns=[],trace=[];
 for(let i=1;i<=t;i++){value=(value*base)%13;trace.push(value);if(value===1)returns.push(i)}
 const kind=value!==1?'第 '+t+' 步不在起點':returns.length===1?'第 '+t+' 步是第一次回到 1':'這次回到 1，但不是第一次';
 const status=value===1 && returns.length===1?'first':value===1?'again':'away';
 return {kind,status,value,returns,trace};
}
export function summarize(s,t){
 const stops=s.returns.length?'各次回程：第 '+s.returns.join('、')+' 步。':'至今沒有正步數回到 1。';
 return '第 '+t+' 步顯示 '+s.value+'。'+stops;
}
export function mount(doc){
 const lab=doc.getElementById('lab'),out=doc.getElementById('inspection');
 if(!lab||!out)return;
 const make=(tag,text,cls)=>{const el=doc.createElement(tag);if(text)el.textContent=text;if(cls)el.className=cls;return el;};
 function draw(){
  const target=Number(lab.querySelector('input[name="at"]:checked')?.value);
  if(!checkpoints.includes(target))return;
  const grid=make('div',null,'receipts');
  for(const {id,base} of machines){
   const r=receipt(base,target), box=make('div',null,'receipt '+r.status);
   box.append(make('h3',id+' · 乘 '+base),make('p',r.kind,'finding'),make('p',summarize(r,target)));
   grid.append(box);
  }
  out.replaceChildren(grid);
 }
 lab.addEventListener('change',draw);draw();lab.hidden=false;
}
if(typeof document!=='undefined')mount(document);
