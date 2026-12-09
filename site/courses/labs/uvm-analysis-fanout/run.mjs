import {initial,parameters,demo} from './model.mjs';
import {diagram} from './figure.mjs';
const q=id=>document.getElementById(id);
let state=initial(new URLSearchParams(location.search)),oldUrl;
function draw(){
 q('count').value=String(state.subscribers);
 q('mismatch').checked=state.mismatch;q('mismatch').disabled=state.subscribers===0;
 const raw=diagram(state),r=demo(state);
 q('graph').innerHTML=raw;if(oldUrl)URL.revokeObjectURL(oldUrl);
 oldUrl=URL.createObjectURL(new Blob([raw],{type:'image/svg+xml'}));q('export').href=oldUrl;
 q('export').download='uvm-fig8-analysis-fanout-'+state.subscribers+(state.mismatch?'-type-check':'')+'.svg';
 q('status').textContent='尚未送出。';
 q('note').textContent=r.branches.some(b=>b.state==='rejected')?'教學模型先拒絕型別不符的連線，只跑保留下來的有效拓撲。不是 SV 編譯結果。':'只在收到交易後，consumer 才呼叫分析埠。';
 q('trace').replaceChildren();
}
function changed(){
 const count=Number(q('count').value);
 state={subscribers:count,mismatch:count>0&&q('mismatch').checked};
 const u=new URL(location.href);u.search=parameters(state).toString();history.replaceState(null,'',u);draw();
}
q('count').onchange=q('mismatch').onchange=changed;
q('run').onclick=()=>{
 const r=demo(state);
 q('trace').replaceChildren(...r.trace.map(e=>{
  const li=document.createElement('li');li.textContent=e.phase+' · '+e.where+' · '+e.step;return li;
 }));
 const same=r.writes.length>0&&r.writes.every(w=>w.transaction===r.received);
 q('status').textContent='主路取出 1 筆；分析分支收到 '+r.writes.length+' 次。'+(same?'收到的是同一交易參照。':'沒有分析回呼。')+'write() 在 δB 內返回。';
};
draw();
