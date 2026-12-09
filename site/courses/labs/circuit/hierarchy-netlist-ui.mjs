import {currentNetlist,scopeLabel} from './hierarchy-netlist.mjs?v=u7-net-jump-1';

export function mountHierarchyNetlist(host,{editor,openWave,openCircuit}){
 const doc=host.ownerDocument;
 const el=(tag,text='')=>{const n=doc.createElement(tag);n.textContent=text;return n;};
 const label=(text,name)=>{
  const field=el('label',text+' '),pick=el('select');
  pick.setAttribute('aria-label',name);field.append(pick);return {field,pick};
 };
 const heading=el('h3','網表與扇出｜目前階層電路');
 const controls=el('div');controls.className='hier-net-controls';
 const sc=label('層級','網表層級'),net=label('訊號','網表訊號');controls.append(sc.field,net.field);
 const stats=el('p');stats.className='hier-net-stats';stats.setAttribute('role','status');
 const body=el('div');body.className='hier-net-body';
 const legend=el('p','接收腳按實際邏輯閘端點計數；階層埠名稱與輸出負載另外列出，不重複計入扇出。');
 const wave=el('button','帶到波形');wave.type='button';
 let model,current='tree/d2',level='tree';
 const options=(picker,rows,preferred)=>{
  picker.replaceChildren(...rows.map(([id,title])=>{const o=el('option',title);o.value=id;return o;}));
  picker.value=rows.some(([id])=>id===preferred)?preferred:rows[0]?.[0]??'';
 };
 function renderDetails(){
  current=net.pick.value;
  const n=model.nets.get(current);if(!n)return;
  const title=el('p','驅動：'+n.source.path+' ('+n.source.label+')｜目前 '+n.value);
  const sums=el('p','閘接收腳：'+n.loads.length+'｜直接輸出負載：'+n.terminals.length);
  const occurrences=el('ul');
  for(const d of n.loads){
   const row=el('li',d.path+' · '+d.gate+' 腳 '+d.pin+' ');
   const at=el('button','在圖上定位');at.type='button';
   at.setAttribute('aria-label','在圖上定位 '+d.path+' 腳 '+d.pin);
   at.onclick=()=>openCircuit(d);
   row.append(at);occurrences.append(row);
  }
  const load=el('p',n.terminals.length?'終端：'+n.terminals.join('、'):'沒有直接輸出終端。');
  const names=el('details');names.append(el('summary','對應的模組埠'));
  const list=el('ul');
  for(const n of new Set(model.nets.get(current).aliases))list.append(el('li',n));
  if(list.children.length)names.append(list);else names.append(el('p','沒有其他模組埠別名。'));
  const probe=n.probePaths.find(k=>k.includes('.'))??n.probePaths[0];
  const route=n.source.kind==='input'?{stimulus:n.source.key}:n.terminals.length?{output:n.terminals[0].replace(/^T/,'s')}:probe?{probe}:null;
  wave.hidden=route===null;
  wave.textContent=route?.stimulus?'作為波形切換輸入':route?.probe?'在波形加探針':'在波形看此輸出';
  wave.onclick=route?()=>openWave(route):null;
  body.replaceChildren(title,sums,load,occurrences,names,wave);
 }
 function changeScope(){
  level=sc.pick.value;
  options(net.pick,(model.catalog.get(level)??[]).map(n=>[n.net,n.labels.join('／')]),current);
  renderDetails();
 }
 sc.pick.onchange=changeScope;net.pick.onchange=renderDetails;
 function refresh(){
  model=currentNetlist(editor.simulationSnapshot());
  const {measure:s}=model;
  stats.textContent=s.drivenNets+' 條有驅動的網路｜'+s.gateLoads+' 個閘接收腳｜'+s.terminals+' 個輸出終端';
  options(sc.pick,[...model.catalog.keys()].map(k=>[k,scopeLabel(k)]),level);
  changeScope();
 }
 host.append(heading,controls,stats,body,legend);
 function showInput({scope,node,pin}){
  const target=model.netAtInput(scope,node,pin);
  if(!target||!model.catalog.get(scope)?.some(n=>n.net===target))return false;
  level=scope;current=target;sc.pick.value=scope;changeScope();net.pick.focus();return true;
 }
 return {refresh,showInput};
}
