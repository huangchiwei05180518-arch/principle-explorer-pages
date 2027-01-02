(() => {
'use strict';
const devices=[{id:'MP',d:'Y',g:'A',s:'VDD',b:'VDD',model:'PDEV',w:2},{id:'MN',d:'Y',g:'A',s:'GND',b:'GND',model:'NDEV',w:1}];
const vdd=1.8, threshold=vdd/2;
const channelLength=.18, modulation=.04;
const nmos={vto:.45,kp:110},pmos={vto:-.45,kp:55};
const modelCard=(id,type,{vto,kp})=>`.model ${id} ${type} (LEVEL=1 VTO=${vto} KP=${kp}u LAMBDA=${modulation})`;
const node=n=>n==='GND'?'0':n;
const nandDevices=[
 {id:'MPA',d:'Y',g:'A',s:'VDD',b:'VDD',model:'PDEV'},
 {id:'MPB',d:'Y',g:'B',s:'VDD',b:'VDD',model:'PDEV'},
 {id:'MNA',d:'Y',g:'A',s:'X',b:'GND',model:'NDEV'},
 {id:'MNB',d:'X',g:'B',s:'GND',b:'GND',model:'NDEV'}];
const caps=[2,120],slews=[20,300],widths=[1,6];
function netlist(c,{gate='inv',slew=80,width=2,b=1}={}){
 if(!Number.isInteger(c)||c<caps[0]||c>caps[1])throw Error('電容必須為 2 至 120 fF 的整數');
 if(!Number.isInteger(slew)||slew<slews[0]||slew>slews[1]||slew%10)throw Error('輸入邊緣時間必須為 20 至 300 ps（步距 10）');
 if(!Number.isInteger(width*2)||width<widths[0]||width>widths[1])throw Error('PMOS 寬度必須為 1 至 6 µm（步距 0.5）');
 if(!['inv','nand'].includes(gate)||![0,1].includes(b))throw Error('無效的電路設定');
 return [gate==='nand'?'CMOS NAND2 teaching model':'CMOS inverter teaching model','Vdd VDD 0 1.8',`Vin A 0 PULSE(0 1.8 1n ${slew}p ${slew}p 3n 7n)`,
 ...(gate==='nand'?[`Vb B 0 ${b*vdd}`]:[]),
 ...(gate==='nand'?nandDevices:devices).map(m=>[m.id,...[m.d,m.g,m.s,m.b].map(node),m.model,`L=${channelLength}u`,'W='+(m.model==='PDEV'?width:1)+'u'].join(' ')),
 `Cload Y 0 ${c}f`,modelCard('PDEV','PMOS',pmos),modelCard('NDEV','NMOS',nmos),'.temp 25','.tran 5p 7n 0 5p',gate==='nand'?'.save v(a) v(b) v(y) v(x)':'.save v(a) v(y)','.end'].join('\n');
}
// Use the fully driven MOS current at half the supply to estimate its on-resistance.
function midpointResistance({vto,kp},width){
 const overdrive=vdd-Math.abs(vto), drain=threshold;
 const current=kp*(width/channelLength)*(overdrive*drain-drain**2/2)*(1+modulation*drain);
 return 1000*drain/current; // V / µA converted to kΩ
}
function pathResistance(graph,bits,onValue,unit){
 if(graph.g)return Number(!!bits[graph.g])===onValue?unit:Infinity;
 const left=pathResistance(graph.l,bits,onValue,unit),right=pathResistance(graph.r,bits,onValue,unit);
 return graph.op==='s'?left+right:1/(1/left+1/right);
}
function estimateRC(model,{drive,c,width}){
 if(model.output(drive,0)===model.output(drive,1))return null;
 const down=pathResistance(model.nGraph,{...model.bits,[drive]:1},1,midpointResistance(nmos,1));
 const up=pathResistance(model.pGraph,{...model.bits,[drive]:0},0,midpointResistance(pmos,width));
 // kΩ × fF gives ps. ln(2) matches the half-supply crossing.
 return {down,up,fall:Math.LN2*down*c,rise:Math.LN2*up*c};
}
function rcVoltage(time,{ar,af,rc,o,steady}){
 if(!rc)return steady*vdd;
 if(time<ar)return vdd;
 const discharge=until=>vdd*Math.exp(-(until-ar)*1e12/(rc.down*o.c));
 if(time<af)return discharge(time);
 const initial=discharge(af);
 return vdd+(initial-vdd)*Math.exp(-(time-af)*1e12/(rc.up*o.c));
}
function rcCrossings(d){
 if(!d.rc)return {};
 const fall=d.ar+d.rc.fall*1e-12;
 if(fall>=d.af)return {};
 const initial=rcVoltage(d.af,d);
 const rise=d.af+d.rc.up*d.o.c*1e-12*Math.log((vdd-initial)/(vdd-threshold));
 return {fall,rise};
}
function logic(gate,a,b){return Number(gate==='nand'?!(a&&b):!a);}
function crossing(t,v,value,rise,after=0){
 for(let i=1;i<v.length;i++){
  const a=v[i-1],b=v[i];
  if(rise?a<value&&b>=value:a>value&&b<=value){const x=t[i-1]+(t[i]-t[i-1])*(value-a)/(b-a);if(x>=after)return x;}
 }return NaN;
}
function measure(r,{gate='inv',b:fixedB=1,slew=80,drive='A',steady=null}={}){
 const get=k=>r.data?.find(o=>o.name.toLowerCase()===k)?.values;
 const t=get('time'),a=get('v('+drive.toLowerCase()+')'),y=get('v(y)'),b=gate==='nand'?get('v(b)'):null,x=gate==='nand'?get('v(x)'):null;
 if(!t||!a||!y||t.length!==a.length||a.length!==y.length||t.length<20)throw Error('引擎沒有回傳完整波形');
 const ar=crossing(t,a,threshold,true), af=crossing(t,a,threshold,false,ar);
 if(steady!==null)return {t,a,y,ar,af,yf:NaN,yr:NaN,fall:null,rise:null};
 if(gate==='nand'&&fixedB===0){if(!b||!x||b.length!==t.length||x.length!==t.length||!y.every(v=>v>threshold))throw Error('B＝0 時預期 Y 保持高');return {t,a,y,b,x,ar,af,yf:NaN,yr:NaN,fall:null,rise:null};}
 const yf=crossing(t,y,threshold,false,1e-9), yr=crossing(t,y,threshold,true,4e-9+slew*1e-12);
 if(![ar,af,yf,yr].every(Number.isFinite)||yf>af||yr>t.at(-1))throw Error('波形沒有足夠的有效交越點');
 return {t,a,y,b,x,ar,af,yf,yr,fall:(yf-ar)*1e12,rise:(yr-af)*1e12};
}
function circuitNetlist(model,{c,slew,width,drive}){
 if(!model.names.includes(drive))throw Error('請選擇電路內的輸入');
 const original=netlist(c,{slew,width}).split('\n');
 const sources=model.names.map(name=>name===drive
  ? `Vin ${name} 0 PULSE(0 1.8 1n ${slew}p ${slew}p 3n 7n)`
  : `Vinput${name} ${name} 0 ${model.bits[name]?vdd:0}`);
 const devices=[...model.p.map(m=>[m,m.b,m.a,'VDD','PDEV',width]),...model.n.map(m=>[m,m.a,m.b,'0','NDEV',1])];
 const mos=devices.map(([m,d,source,body,kind,w])=>`M${m.id} ${node(d)} ${m.g} ${node(source)} ${body} ${kind} L=${channelLength}u W=${w}u`);
 return [original[0],original[1],...sources,...mos,
  ...original.filter(line=>line.startsWith('Cload ')||line.startsWith('.model ')||line.startsWith('.temp ')||line.startsWith('.tran ')),
  `.save v(${drive.toLowerCase()}) v(y)`,'.end'].join('\n');
}
if(typeof module!=='undefined')module.exports={netlist,measure,crossing,logic,circuitNetlist,estimateRC,rcVoltage,rcCrossings};
if(typeof document==='undefined')return;

const loadSession=()=>import('./spice-session.mjs');
function mountWave(root,readCircuit){
const $=id=>root.querySelector('#'+id);
const l=(x,y,s,extra='')=>`<text x="${x}" y="${y}" ${extra}>${s}</text>`;
let circuitKey;
let last=null, reference=null, mode='fall';
function graph(d){
 const rc=rcCrossings(d);
 const rightEdge=(minimum,key,edge)=>Math.min(7,Math.max(minimum,Math.max(d[key]||0,reference?.[key]||0,rc[edge]||0)*1e9+.08));
 const ranges={all:[0,7],fall:[.94,rightEdge(1.64,'yf','fall')],rise:[3.94,rightEdge(5.04,'yr','rise')]};
 const [xmin,xmax]=ranges[mode],x=n=>58+522*(n-xmin)/(xmax-xmin),y=v=>220-106*v;
 const path=points=>points.map(([t,v],i)=>(i?'L':'M')+x(t).toFixed(2)+','+y(v).toFixed(2)).join('');
 const measured=(arr,result=d)=>path(result.t.map((v,i)=>[v*1e9,arr[i]]).filter(([t])=>t>=xmin-.01&&t<=xmax+.01));
 const sampleCount=Math.ceil((xmax-xmin)/.003);
 const rcPoints=Array.from({length:sampleCount+1},(_,i)=>xmin+(xmax-xmin)*i/sampleCount);
 for(const t of [d.ar*1e9,d.af*1e9])if(t>xmin&&t<xmax)rcPoints.push(t);
 const predicted=path(rcPoints.sort((a,b)=>a-b).map(t=>[t,rcVoltage(t*1e-9,d)]));
 const grid=[0,.9,1.8].map(v=>`<line x1="58" x2="580" y1="${y(v)}" y2="${y(v)}" stroke="${v===.9?'#8995a6':'#dde5ee'}" ${v===.9?'stroke-dasharray="5 4"':''}/>`+l(22,y(v)+4,String(v))).join('');
 const times=Array.from({length:5},(_,i)=>xmin+(xmax-xmin)*i/4);
 const inputs=mode==='all'?[d.ar,d.af]:[mode==='fall'?d.ar:d.af];
 const inputDots=inputs.filter(Number.isFinite).map(t=>`<line x1="${x(t*1e9)}" x2="${x(t*1e9)}" y1="29" y2="220" stroke="#2761b0" opacity=".36" stroke-dasharray="4 4"/><circle cx="${x(t*1e9)}" cy="${y(threshold)}" r="4" fill="#2761b0"/>`).join('');
 const edges=mode==='all'?['fall','rise']:[mode];
 const inRange=t=>Number.isFinite(t)&&t*1e9>=xmin&&t*1e9<=xmax;
 const summary=[];
 const marks=edges.map(edge=>{
  const timing=rc[edge],spice=edge==='fall'?d.yf:d.yr;
  const hasRC=inRange(timing),hasSpice=inRange(spice);
  if(!hasRC&&!hasSpice)return '';
  const rx=x(timing*1e9),sx=x(spice*1e9),level=y(threshold);
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const rcLabel=clamp(rx-15,105,522),spiceLabel=clamp(sx+15,65,504);
  const rcMark=hasRC?`<path class="wave-crossing-rc" d="M${rx} ${level}L${rcLabel+4} 91" fill="none"/>${l(rcLabel,91,'RC','class="wave-crossing-label wave-crossing-rc" text-anchor="end"')}<path data-crossing="rc" class="wave-crossing-rc" d="M${rx} ${level-6}l6 6-6 6-6-6Z"/>`:'';
  const spiceMark=hasSpice?`<path class="wave-crossing-spice" d="M${sx} ${level}L${spiceLabel-4} 160" fill="none"/>${l(spiceLabel,169,'SPICE','class="wave-crossing-label wave-crossing-spice"')}<circle data-crossing="spice" class="wave-crossing-spice" cx="${sx}" cy="${level}" r="8"/>`:'';
  const direction=edge==='fall'?'下降':'上升';
  const gap=hasRC&&hasSpice?`${(Math.abs(spice-timing)*1e12).toFixed(1)} ps`:'';
  if(gap)summary.push(`輸出${direction}跨過 0.9 V 時，RC 與 SPICE 相差 ${gap}`);
  const delta=gap?l(mode==='all'?clamp((rx+sx)/2,152,486):571,57,mode==='all'?`${direction}差 ${gap}`:`差 ${gap}`,`class="wave-crossing-delta" text-anchor="${mode==='all'?'middle':'end'}"`):'';
  return `<g data-edge="${edge}">${spiceMark}${rcMark}${delta}</g>`;
 }).join('');
 $('wave').setAttribute('aria-label',['輸入、SPICE 輸出與 RC 預估波形',...summary].join('。'));
 $('wave').innerHTML=`<defs><clipPath id="plot"><rect x="58" y="25" width="522" height="200"/></clipPath></defs>${grid}${l(15,16,'電壓 (V)','class="wave-axis-title"')}${times.map(t=>l(x(t),241,t.toFixed(mode==='all'?1:2),'text-anchor="middle"')).join('')}${l(580,262,'時間 (ns)','text-anchor="end"')}<g clip-path="url(#plot)">${reference?`<path id="referenceTrace" d="${measured(reference.y,reference)}" fill="none" stroke="#a0550b" stroke-width="3" stroke-dasharray="6 5"/>`: ''}<path d="${measured(d.a)}" fill="none" stroke="#2761b0" stroke-width="2.6"/><path id="spiceTrace" d="${measured(d.y)}" fill="none" stroke="#007e70" stroke-width="3.4"/><path id="rcTrace" d="${predicted}" fill="none" stroke="#87438c" stroke-width="3.8" stroke-dasharray="9 6"/>${inputDots}</g>${marks}`;
}
root.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{
 mode=b.dataset.view;root.querySelectorAll('[data-view]').forEach(v=>v.setAttribute('aria-pressed',String(v===b)));if(last)graph(last);
}));
const simButton=$('simulate'),range=$('load'),status=$('status'),slewControl=$('slew'),widthControl=$('width'),driveInput=$('driveInput');
const figure=$('wave').closest('figure');
let session=null,busy=false,slewTimer;
// 手機版收合設定時，只有 done 會隱藏；載入中、待更新和失敗都要看得到。
const say=(text,state)=>{status.textContent=text;status.dataset.state=state;};
const settings=()=>({drive:driveInput.value,c:Number(range.value),slew:Number(slewControl.value),width:Number(widthControl.value)});
const describe=o=>`${o.c} fF、${o.slew} ps、PMOS ${o.width.toFixed(1)} µm`+`、輸入 ${o.drive}`;
function showDelays(result){
 const format=value=>Number.isFinite(value)?value.toFixed(1)+' ps':result?'無切換':'—';
 $('fall').textContent=format(result?.fall);
 $('rise').textContent=format(result?.rise);
 $('rcFall').textContent=format(result?.rc?.fall);
 $('rcRise').textContent=format(result?.rc?.rise);
 const rc=result?.rc;
 const calculation=(r,t)=>`ln(2) × ${r.toFixed(3)} kΩ × ${result.o.c} fF ≈ ${format(t)}`;
 $('rcCalculation').textContent=rc
  ? `輸出下降 ${calculation(rc.down,rc.fall)}。輸出上升 ${calculation(rc.up,rc.rise)}。`
  : result?'這組輸入沒有使輸出切換。':'等待同一組設定的模擬結果。';
}
function change({auto=false}={}){
 const o=settings();
 $('loadValue').textContent=o.c+' fF';$('slewValue').textContent=o.slew+' ps';$('widthValue').textContent=o.width.toFixed(1)+' µm';
 root.querySelectorAll('[data-cap]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.cap)===o.c)));
 if(session&&!busy&&last){
  const matches=describe(last.o)===describe(o);
  showDelays(matches?last:null);
  figure.setAttribute('aria-busy',String(!matches));
  if(matches)say('已由 ngspice 計算：'+describe(o)+'。','done');
  else say(auto?'正在更新輸入邊緣…':'波形仍是上次的結果。按「執行模擬」更新。',auto?'busy':'stale');
 }
}
function drawReference(){
 $('traceRef').hidden=!reference;$('unpin').hidden=!reference;$('pin').textContent=reference?'替換基準':'固定這組為基準';
 const delta=(a,b)=>a===null||b===null?'無切換資料':`${a-b>=0?'+':'−'}${Math.abs(a-b).toFixed(1)} ps`;
 $('refText').textContent=reference?`基準：${describe(reference.o)}。目前減基準：下降 ${delta(last.fall,reference.fall)}，上升 ${delta(last.rise,reference.rise)}。`:'';
 graph(last);
}
$('pin').addEventListener('click',()=>{reference=last;drawReference();});
$('unpin').addEventListener('click',()=>{reference=null;drawReference();});
$('download').addEventListener('click',()=>{
 if(!last)return;
 const {t,a,y,o}=last;
 const csv=[`time_s,${o.drive}_V,Y_V`,...t.map((v,i)=>[v,a[i],y[i]].join(','))].join('\n');
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 link.download=`cmos-${o.drive}-${o.c}fF-${o.slew}ps-W${o.width}um.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
});
const controls=[range,widthControl,driveInput,...root.querySelectorAll('[data-cap]')];
[range,widthControl].forEach(c=>c.addEventListener('input',change));
slewControl.addEventListener('input',()=>{
 change({auto:true});
 clearTimeout(slewTimer);
 slewTimer=setTimeout(run,110);
});
slewControl.addEventListener('change',run);
range.addEventListener('change',run);
driveInput.addEventListener('change',()=>{resetWave();run();});
root.querySelectorAll('[data-cap]').forEach(b=>b.addEventListener('click',()=>{range.value=b.dataset.cap;change();run();}));
async function run(){
 clearTimeout(slewTimer);
 if(busy||!session)return;
 const o=settings(),model=readCircuit();
 const low=model.output(o.drive,0),high=model.output(o.drive,1),steady=low===high?low:null;
 const runKey=circuitKey;
 const isCurrent=()=>runKey===circuitKey&&o.slew===Number(slewControl.value);
 busy=true;simButton.disabled=true;
 controls.forEach(b=>b.disabled=true);
 showDelays(null);
 figure.setAttribute('aria-busy','true');
 say('正在模擬 '+describe(o)+'…','busy');
 try{
   const text=circuitNetlist(model,o), d=measure(await session.runDeck(text),{...o,steady});
   if(!isCurrent())return;
   last={...d,o,steady,rc:estimateRC(model,o)};$('netlist').textContent=text;
   showDelays(last);
   $('measureHint').textContent=d.fall===null?`其餘輸入固定時，Y 保持在邏輯 ${steady}，沒有可量的傳播延遲。`:`延遲從 ${o.drive} 跨過 0.9 V 算到 Y 跨過 0.9 V。`;
   $('pin').disabled=false;$('download').disabled=false;
   drawReference();say('已由 ngspice 計算：'+describe(o)+'。','done');
 }catch(e){if(isCurrent())say('模擬未完成：'+e.message,'error');}
 finally{
  busy=false;controls.forEach(b=>b.disabled=false);simButton.disabled=false;
  if(isCurrent())figure.setAttribute('aria-busy','false');
  else run();
 }
}
function resetWave(){
 circuitKey=readCircuit().key+'|'+driveInput.value;
 last=reference=null;
 $('wave').replaceChildren();
 $('wave').setAttribute('aria-label','輸入、SPICE 輸出與 RC 預估波形');
 $('waveInput').textContent=driveInput.value+' · 輸入';
 $('netlist').textContent='';
 showDelays(null);
 $('refText').textContent='';
 $('traceRef').hidden=$('unpin').hidden=true;
 $('pin').textContent='固定這組為基準';
 $('pin').disabled=$('download').disabled=true;
 $('measureHint').textContent='延遲從輸入跨過 0.9 V 算到輸出跨過 0.9 V。';
}
function refresh(){
 const model=readCircuit(),before=driveInput.value;
 // Keep the same input selected while it is still part of the shared circuit.
 if([...driveInput.options].map(option=>option.value).join()!==model.names.join())
  driveInput.replaceChildren(...model.names.map(name=>new Option(name,name)));
 driveInput.value=model.names.includes(before)?before:model.names[0];
 if(circuitKey===model.key+'|'+driveInput.value)return;
 resetWave();
 run();
}
simButton.addEventListener('click',run);
root.addEventListener('circuit-change',refresh);
controls.forEach(b=>b.disabled=true);
refresh();
change();
// 引擎壓縮後約 5.7 MB。只有自組電路用得到這裡的波形，其他實驗需要時自己載入。
let started=false;
function start(){
 if(started)return;
 started=true;
 loadSession().then(async module=>{
  await module.loadEngine();
  session=module;
  return run();
 }).catch(()=>{
  say('無法啟動模擬引擎。請重新整理頁面。','error');
 });
}
root.addEventListener('lab-layout',()=>{if(root.dataset.labMode==='builder')start();});
if(!new URLSearchParams(location.search).has('experiment'))start();
}
window.CmosLab={mount:mountWave};
})();
