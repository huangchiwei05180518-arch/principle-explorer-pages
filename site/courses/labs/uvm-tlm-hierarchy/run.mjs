import {links,state,query,inspect} from './model.mjs';
import {diagram} from './figure.mjs';
const by=id=>document.getElementById(id);
let current=state(new URLSearchParams(location.search)), previous;
for(const link of links){
 const button=document.createElement('button');button.textContent=link.id;button.dataset.edge=link.id;by('steps').append(button);
}
function render(){
 const info=inspect(current), out=diagram(current);
 by('graph').innerHTML=out;
 by('type').checked=current.mismatch;by('type').disabled=!info;
 by('method-controls').hidden=current.edge!=='D';by('methods').value=current.methodCheck||'';
 for(const b of by('steps').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.edge===current.edge));
 if(!info) by('trace').textContent='主路資料從 stim 向右走到 drv。兩個 fifo 是同一類別的不同實例，不是跨框共用同一條 FIFO。';
 else {
   const n=info.kind==='port-to-port'?'子端口接到父端口':info.kind==='export-to-export'?'父 export 接到子 export':'同層 port 接到 export';
   const methodDetail=info.requested?'呼叫端要求 '+info.requested.join('、')+'；提供端有 '+info.provided.join('、')+'。'+(info.missing.length?'缺少 '+info.missing.join('、')+'。':'方法足夠。'):'';
   const status=info.compatible?'方法：'+info.method+'；交易：'+info.transaction+'。':info.outType!==info.targetType?'來源 trans、目標 other_trans，交易型別不同，不能接線。':'兩端都是 trans；型別相同，但提供方法不足，不能接線。';
   by('trace').textContent=info.id+' · '+n+'。接線：'+info.from+'.connect('+info.to+')。'+status+methodDetail;
 }
 if(previous)URL.revokeObjectURL(previous);
 previous=URL.createObjectURL(new Blob([out],{type:'image/svg+xml'}));by('export').href=previous;
 by('export').download='uvm-fig7-tlm-hierarchy'+(current.edge?'-'+current.edge:'')+(current.mismatch?'-type-check':'')+(current.methodCheck?'-methods-'+current.methodCheck:'')+'.svg';
}
function update(){
 const url=new URL(location.href);url.search=query(current).toString();history.replaceState(null,'',url);render();
}
by('steps').addEventListener('click',event=>{
 if(!event.target.matches('button[data-edge]'))return;
 current.edge=event.target.dataset.edge;if(!current.edge)current.mismatch=false;if(current.edge!=='D')delete current.methodCheck;update();
});
by('type').addEventListener('change',()=>{current.mismatch=by('type').checked;update()});
by('methods').addEventListener('change',()=>{current.methodCheck=by('methods').value;update()});
render();
