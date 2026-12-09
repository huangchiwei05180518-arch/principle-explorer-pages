import {compareRead,valueAt} from './sram-read-model.mjs';
const host=document.getElementById('sram-read-compare');
host.innerHTML=`<summary>SRAM 讀取：6T 與 8T</summary><section class="card">
<h2>對照讀取線與儲存節點</h2><p>左側固定為 6T 讀 0；右側可調 8T 的儲存位元、讀取選取與 RBL 負載。兩者共用模擬工具，但不共用電路接線。這裡只看讀取，不包含寫入或感測放大器。</p>
<div class="bar"><label>8T 儲存位元 <select data-bit><option>0</option><option>1</option></select></label> <label><input type="checkbox" data-select checked> 選取 8T 讀取埠</label> <label>8T RBL 負載（fF） <input type="number" min="1" max="200" step="1" value="20" data-load></label> <button type="button" data-run>模擬讀取</button></div>
<div class="bar"><label>6T 探針 <select data-six></select></label><label>8T 探針 <select data-eight></select></label></div>
<p role="status"></p><div data-result></div></section>`;
const pick=s=>host.querySelector(s), left=pick('[data-six]'),right=pick('[data-eight]'),run=pick('[data-run]'), out=pick('[data-result]'), status=pick('[role=status]');
for(const [el,names] of [[left,['bl','blb','q','qb','wl']],[right,['rbl','q','qb','rwl']]])for(const name of names)el.add(new Option(name.toUpperCase(),name));
let data=null, revision=0;
function chart(six,eight,n6,n8) {
  const line=(m,n)=>m.time.map((t,i)=>`${(44+t*.244).toFixed(2)},${(166-72*m.signals[n][i]).toFixed(2)}`).join(' ');
  const c6='#12656a',c8='#9d401a';
  return `<svg viewBox="0 0 560 205" width="100%" role="img" aria-label="6T 與 8T 探針電壓對照，橫軸 ps，縱軸 V">
  <path d="M44 26V166H532 M44 36.4H532 M312.4 26V166" fill="none" stroke="currentColor" opacity=".4"/>
  <g fill="currentColor" font-size="13"><text x="8" y="36">1.8 V</text><text x="18" y="167">0</text><text x="42" y="185">0</text><text x="287" y="185">1100</text><text x="482" y="185">2000 ps</text></g>
  <polyline points="${line(six,n6)}" fill="none" stroke="${c6}" stroke-width="2.5"/><polyline points="${line(eight,n8)}" fill="none" stroke="${c8}" stroke-width="2.5" stroke-dasharray="7 4"/></svg>
  <p>實線：6T ${n6.toUpperCase()}；虛線：8T ${n8.toUpperCase()}。</p>`;
}
function render(){
  if(!data)return;
  const {six,eight}=data, a=left.value,b=right.value, f=x=>x.toFixed(3);
  out.innerHTML=chart(six,eight,a,b)+`<table><caption>同一時點比較探針；Q 擾動為整段最大偏移</caption><thead><tr><th scope="col">讀取量測</th><th scope="col">6T</th><th scope="col">8T</th></tr></thead><tbody>
  <tr><th scope="row">1100 ps 探針（V）</th><td>${f(valueAt(six,a,1100))}</td><td>${f(valueAt(eight,b,1100))}</td></tr>
  <tr><th scope="row">Q 最大擾動（V）</th><td>${f(six.peak)}</td><td>${f(eight.peak)}</td></tr>
  <tr><th scope="row">模擬末端保留位元</th><td>${six.retained?'是':'否'}</td><td>${eight.retained?'是':'否'}</td></tr></tbody></table>`;
}
left.onchange=right.onchange=render;
for (const key of ['[data-bit]','[data-select]','[data-load]'])pick(key).oninput=()=>{revision++;data=null;out.replaceChildren();status.textContent='參數已改，請重新模擬。';};
run.onclick=async()=>{
 const rev=++revision;
 run.disabled=true; data=null;out.replaceChildren();status.textContent='正在模擬兩種讀取電路…';
 try{
  const solved=await compareRead(Number(pick('[data-bit]').value),pick('[data-select]').checked,pick('[data-load]').valueAsNumber);
  if(rev===revision){data=solved;render();status.textContent='已完成兩側的 ngspice 模擬。';}
 }catch(e){if(rev===revision)status.textContent='模擬未完成：'+e.message;}
 finally{run.disabled=false;}
};
if(new URLSearchParams(location.search).get('example')==='sram-read')host.open=true;
