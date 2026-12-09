import {runSense,probeAt,probes} from './sense-model.mjs';
import {fileLink,waveCsv,waveSvg} from '../cmos/a6/evidence.mjs';
const host=document.querySelector('#sram-sense-compare');
host.innerHTML=`<summary>SRAM 感測放大器</summary><section class="card"><h2>從位線的小壓差讀出 0 或 1</h2>
<p>這個範例使用獨立的 6T 位元格和 BL／BLB 差動感測器，不接 8T 的單端 RBL。感測未啟用時仍可量到壓差，但不代表已判讀。</p>
<div class="bar"><label>儲存位元 <select data-bit><option>0</option><option>1</option></select></label>
<label>感測時序 <select data-mode><option value="early">提早</option><option value="normal" selected>正常</option><option value="late">延後</option><option value="disabled">停用</option></select></label>
<button type="button" data-run>模擬感測</button></div>
<div class="bar"><label>實線探針 <select data-a></select></label><label>虛線探針 <select data-b></select></label></div>
<p role="status"></p><div data-result></div><style>@media (min-width:950px){#sram-sense-compare [data-result]{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(16rem,1fr);gap:1.1rem;align-items:start}#sram-sense-compare [data-result] table{margin:0}#sram-sense-compare [data-result] p{margin:.3rem 0}}</style>
<div class="bar" data-downloads hidden><a data-csv>波形 CSV</a><a data-svg>圖表 SVG</a><a data-cir>SPICE 接線</a></div>
</section>`;
const q=s=>host.querySelector(s),a=q('[data-a]'),b=q('[data-b]'),run=q('[data-run]'),status=q('[role=status]'),out=q('[data-result]'), downloads=q('[data-downloads]');
for (const el of [a,b])for(const n of probes)el.add(new Option(n==='sa'?'SAE':n.toUpperCase(),n));
a.value='bl';b.value='blb';
let revision=0,data=null;
function clear(){revision++;data=null;out.replaceChildren();downloads.hidden=true;}
function render(){
 if(!data)return;
 const x=t=>42+(t-820)*1.164, y=v=>156-v*70;
 const path=n=>data.time.flatMap((t,i)=>t>=820&&t<=1240?[`${x(t).toFixed(2)},${y(data.voltage(n)[i]).toFixed(2)}`]:[]).join(' ');
 const {sample,sense,delta,captured,finalS,finalSB,rail,held,mode}=data;
 const v=n=>n.toFixed(3), mv=n=>(n*1000).toFixed(1);
 const name=n=>n==='sa'?'SAE':n.toUpperCase();
 out.innerHTML=`<div><svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 560 191" role="img" aria-label="感測波形">
 <path d="M42 29V156H531 M42 30H531 M${x(sample)} 25V156" stroke="#737c85" fill="none"/>
 <g fill="currentColor" font-size="13"><text x="6" y="34">1.8 V</text><text x="22" y="158">0</text><text x="42" y="176">820</text><text x="${x(sample)-22}" y="176">${sample}</text><text x="480" y="176">1240 ps</text></g>
 <polyline points="${path(a.value)}" fill="none" stroke="#12656a" stroke-width="2.5"/>
 <polyline points="${path(b.value)}" fill="none" stroke="#9d401a" stroke-width="2.5" stroke-dasharray="7 4"/></svg>
 <p>${mode==='disabled'?'SAE 維持低；垂直標記為與正常條件同比較的取樣時刻':'SAE 在 '+sense+' ps 通過半高；垂直標記為啟用前的取樣時刻'}。</p>
 <p>實線 ${name(a.value)} ${v(probeAt(data,a.value))} V；虛線 ${name(b.value)} ${v(probeAt(data,b.value))} V（${sample} ps）。</p></div>
 <table><tbody><tr><th scope="row">位線差 BLB − BL</th><td>${mv(delta)} mV</td></tr><tr><th scope="row">閂鎖輸入差 SB − S</th><td>${mv(captured)} mV</td></tr><tr><th scope="row">最終 S／SB</th><td>${v(Math.max(0,finalS))}／${v(Math.max(0,finalSB))} V</td></tr><tr><th scope="row">輸出分到兩端</th><td>${rail?'是':'否'}</td></tr><tr><th scope="row">模擬末端保留位元</th><td>${held?'是':'否'}</td></tr></tbody></table>`;
 fileLink(q('[data-csv]'),'sram-sense.csv',waveCsv(data.time,probes.map(n=>[n,data.voltage(n)])),'text/csv');
 fileLink(q('[data-svg]'),'sram-sense-wave.svg',waveSvg(out.querySelector('svg')),'image/svg+xml');
 fileLink(q('[data-cir]'),'sram-sense.cir',data.deck);
 downloads.hidden=false;
}
for(const el of [a,b])el.onchange=render;
for(const k of ['[data-bit]','[data-mode]'])q(k).onchange=()=>{clear();status.textContent='條件已改，請重新模擬。';};
run.onclick=async()=>{
 clear();const current=revision,mode=q('[data-mode]').value;run.disabled=true;status.textContent='正在模擬感測…';
 try{const trace=await runSense(Number(q('[data-bit]').value),mode);if(current!==revision)return;data={...trace,mode};render();status.textContent='已完成 ngspice 模擬。';}
 catch(error){if(current===revision)status.textContent='模擬未完成：'+error.message;}
 finally{run.disabled=false;}
};
const params=new URLSearchParams(location.search);
if(params.get('example')==='sram-sense'){host.open=true; q('[data-bit]').value=params.get('senseBit')==='1'?'1':'0';if(['early','normal','late','disabled'].includes(params.get('senseCase')))q('[data-mode]').value=params.get('senseCase');}
