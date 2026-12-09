import {modes,runA6Timing} from './a6-timing.mjs';
import {waveCsv,waveSvg} from '../cmos/a6/evidence.mjs';

function draw(chart,wave,mode){
 const lo=mode==='reference'?1610:1950,hi=2270,x=t=>43+(t-lo)*377/(hi-lo);
 const names=['d','clk','q'],colors=['#275c53','#5b4f88','#a13c1f'];
 const crossings=[mode==='hold'?wave.dFall:wave.dRise,wave.clk,wave.qCross];
 let markup='';
 names.forEach((signal,row)=>{
  const y=49+row*46, points=[], values=wave.values(signal);
  wave.time.forEach((t,i)=>{if(t>=lo&&t<=hi)points.push(x(t).toFixed(2)+','+(y-values[i]*16).toFixed(2));});
  markup+='<text x="4" y="'+(y-5)+'">'+signal.toUpperCase()+'</text><path d="M43 '+y+'H420" stroke="#becbc8"/><path d="M43 '+(y-14.4)+'H420" stroke="#d5dfdc" stroke-dasharray="3 4"/><polyline points="'+points.join(' ')+'" stroke="'+colors[row]+'" stroke-width="2" fill="none"/>';
  const t=crossings[row];
  if(Number.isFinite(t)&&t>=lo&&t<=hi)markup+='<circle cx="'+x(t)+'" cy="'+(y-14.4)+'" r="3.5" fill="'+colors[row]+'"/>';
 });
 const ticks=mode==='reference'?[1650,1800,2000,2200]:[1960,2000,2080,2160,2240];
 markup+=ticks.map(t=>'<text x="'+x(t)+'" y="171" text-anchor="middle">'+t+'</text>').join('')+'<text x="417" y="186">ps</text>';
 chart.innerHTML=markup;
 chart.setAttribute('aria-label','D、CLK、Q 波形。圓點標出選定的 D 邊緣、CLK 上升和 Q 上升各跨過 0.9 V 的時間。');
}
export function mountA6Dff(root,download){
 const el=k=>root.querySelector('[data-dff="'+k+'"]'),chart=root.querySelector('svg'),mode=el('mode'),offset=el('offset');
 let generation=0, current=null;
 function clear(message){
  generation++;current=null;el('status').textContent=message;el('status').removeAttribute('data-result');
  el('files').hidden=true;el('plot').hidden=true;chart.replaceChildren();
  el('offset-label').hidden=mode.value==='reference';el('guide').textContent=modes[mode.value].guide;
 }
 mode.onchange=()=>{offset.value=modes[mode.value].offset;clear('項目已變更，請重新模擬。');};
 offset.oninput=()=>clear('偏移已變更，請重新模擬。');
 el('settings').onsubmit=async evt=>{
  evt.preventDefault();
  clear('正在用 ngspice 計算暫存器波形。');
  const token=generation;
  try{
   const outcome=await runA6Timing(mode.value,Number(offset.value));
   if(token!==generation)return;
   const {wave,settings,limit,passed}=outcome;
   draw(chart,wave,settings.mode);current=outcome;
   el('status').dataset.result=passed?'pass':'fail';
   const measure=wave.delay===null?'Q 無上升交越':'Clock-to-Q '+wave.delay.toFixed(2)+' ps';
   el('status').textContent=(passed?'擷取通過':'擷取失敗')+' · '+measure+' · 允許上限 '+limit.toFixed(2)+' ps';
   el('plot').hidden=false;el('files').hidden=false;
  }catch(error){if(token===generation)el('status').textContent='模擬未完成，請檢查偏移量再重跑。';}
 };
 const stem=()=>{const {mode,offset}=current.settings;return 'dff-'+mode+(mode==='reference'?'':'-'+offset);};
 el('deck').onclick=()=>{if(current)download(stem()+'.cir',current.wave.deck,'text/plain');};
 el('csv').onclick=()=>{if(current)download(stem()+'.csv',waveCsv(current.wave.time,['d','clk','qm','q'].map(n=>[n,current.wave.values(n)])),'text/csv');};
 el('svg').onclick=()=>{if(current)download(stem()+'.svg',waveSvg(chart),'image/svg+xml');};
 clear('請執行目前設定。');
 return {open(query){
  const k=query.get('timing');
  mode.value=Object.hasOwn(modes,k)?k:'reference';
  const raw=query.get('offset'),v=Number(raw);
  offset.value=raw!==null&&/^-?\d+$/.test(raw)&&v>= -20&&v<=40?v:modes[mode.value].offset;
  clear('請執行目前設定。');root.open=true;
 }};
}
