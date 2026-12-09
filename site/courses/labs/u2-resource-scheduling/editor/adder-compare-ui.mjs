import {compareResources,compareSvg} from './adder-compare.mjs?v=control-legacy-1';

export function mountAdderCompare(host,{download}={}){
 const doc=host.ownerDocument;
 const el=(tag,t)=>{const n=doc.createElement(tag);if(t!==undefined)n.textContent=t;return n;};
 const summary=el('summary','比較 1／2 個單元');
 const legend=el('p','使用表上的同一組運算，只改一種資源的數量，不改目前專案配置。');
 const stats=el('p');stats.setAttribute('role','status');
 const varying=el('label','比較種類 ');
 const kind=el('select');kind.setAttribute('aria-label','比較的單元種類');
 for(const [key,title] of [['ADD','加法類單元'],['MUL','乘法器']]){
  const o=el('option',title);o.value=key;kind.append(o);
 }
 kind.value='ADD';varying.append(kind);
 const label=el('label','標出運算 ');
 const select=el('select');select.setAttribute('aria-label','對照的運算');label.append(select);
 const cards=el('div');cards.className='adder-compare-summary';
 const chart=el('div');chart.className='table-scroll binding-timing';chart.tabIndex=0;
 chart.setAttribute('aria-label','可橫向捲動的雙排程圖');
 const file=el('button','匯出 1／2 個單元對照 SVG');file.type='button';
 let source=null,counts=null,report=null,current='';
 function blocked(){
  label.hidden=cards.hidden=chart.hidden=file.hidden=true;
  select.replaceChildren();cards.replaceChildren();chart.replaceChildren();
 }
 host.append(summary,legend,varying,stats,label,cards,chart,file);
 function paint(){
  if(!report?.supported)return;
  current=select.value;
  cards.replaceChildren(...report.scenarios.map(s=>{
   const d=s.completed.get(current);
   return el('p',s.count+' 個：總 '+s.finish+' 拍；'+current+' 第 '+d.beat+' 拍寫回 '+d.value+'。');
  }));
  chart.innerHTML=compareSvg(report,{target:current});
 }
 select.onchange=paint;
 file.onclick=()=>{
  if(report?.supported)download?.(compareSvg(report,{target:current,full:true}),'u2-one-vs-two-'+(report.variable==='MUL'?'multipliers':'adders')+'.svg','image/svg+xml');
 };
 function populate(){
  if(!source)return;
  try{
   report=compareResources(source,counts,kind.value);
   if(!report.supported){blocked();stats.textContent=report.reason;return;}
   stats.textContent='兩側採用同一排程規則；目前編輯器本身的單元數沒有改動。';
   label.hidden=cards.hidden=chart.hidden=file.hidden=false;
   select.replaceChildren(...report.ops.map(id=>{const n=el('option',id);n.value=id;return n;}));
   select.value=report.ops.includes(current)?current:report.defaultOp;
   paint();
  }catch(e){report=null;blocked();stats.textContent=e.message;}
 }
 function setVariant(){report=null;populate();}
 kind.onchange=setVariant;
 host.ontoggle=()=>{if(host.open&&!report)populate();};
 blocked();
 return {
  show(ops,nextCounts,request={}){
   source=structuredClone(ops);counts={...nextCounts};report=null;
   if(request.kind)kind.value=request.kind;
   if(request.op)current=request.op;
   if(request.expand)host.open=true;
   if(host.open)populate();
  },
  clear(){source=null;counts=null;report=null;blocked();stats.textContent='';}
 };
}
