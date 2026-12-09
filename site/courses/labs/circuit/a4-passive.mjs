import {runDeck} from '../cmos/spice-session.mjs';

const quiet=[[0,0]];
const up=[[0,0],[1000,0],[1002,1.8]];
const down=[[0,1.8],[1000,1.8],[1002,0]];
const patterns={same:up,quiet,opposite:down};
const SAFE=/^[a-z][a-z0-9_]*$/;
const SAFE_NET=/^(?:0|[a-z][a-z0-9_]*)$/;
const number=(v, min, max)=>typeof v==='number'&&v>=min&&v<=max;
export function legacyCouplingProject(mode='same'){
 if(!Object.hasOwn(patterns,mode))throw new Error('不支援的鄰線條件');
 return structuredClone({
  version:1,mode,
  devices:[
   {id:'sig',kind:'voltage',p:'a',n:'0',points:up},
   {id:'neighbor',kind:'voltage',p:'n',n:'0',points:patterns[mode]},
   {id:'driver',kind:'resistor',p:'a',n:'y',value:2000},
   {id:'ground',kind:'capacitor',p:'y',n:'0',value:20},
   {id:'couple',kind:'capacitor',p:'y',n:'n',value:10},
  ],
  probes:{input:'a',output:'y',neighbor:'n'},analysis:{stepPs:.2,stopPs:1600,levelV:.9}
 });
}
export function passiveTransientPlan(project){
 const {devices,probes,analysis}=project||{}, {stepPs,stopPs,levelV}=analysis||{};
 if(project?.version!==1||!Array.isArray(devices)||devices.length<1||devices.length>64||
    !number(stepPs,.01,1000)||!number(stopPs,1,1e6)||stopPs/stepPs>1e5||!number(levelV,-100,100))throw new Error('暫態條件無效');
 const ids=new Set(),nets=new Set();
 const cards=devices.map(d=>{
  if(typeof d?.id!=='string'||!SAFE.test(d.id)||ids.has(d.id)||[d.p,d.n].some(n=>typeof n!=='string'||!SAFE_NET.test(n))||d.p===d.n)throw new Error('元件識別或接線無效');
  ids.add(d.id);nets.add(d.p);nets.add(d.n);
  const ports=d.p+' '+d.n;
  if(d.kind==='voltage'){
   if(!Array.isArray(d.points)||!d.points.length||d.points.length>64||d.points.some((p,i)=>!Array.isArray(p)||p.length!==2||!number(p[0],0,stopPs)||!number(p[1],-100,100)||(i?p[0]<=d.points[i-1][0]:p[0]!==0)))throw new Error('電壓來源波形無效');
   return 'V'+d.id+' '+ports+' '+(d.points.length===1?d.points[0][1]:'PWL('+d.points.map(([ps,v])=>ps+'p '+v).join(' ')+')');
  }
  if(!['resistor','capacitor'].includes(d.kind)||!number(d.value,.0001,1e12))throw new Error('只支援電阻、電容與電壓來源');
  const r=d.kind==='resistor';return (r?'R':'C')+d.id+' '+ports+' '+d.value+(r?'':'f');
 });
 if(!nets.has('0')||!probes||['input','output','neighbor'].some(p=>!nets.has(probes[p])||probes[p]==='0')||new Set(Object.values(probes)).size!==3)throw new Error('需要有效的輸入、輸出、鄰線探針');
 const vectors=['input','output','neighbor'].map(key=>'v('+probes[key]+')');
 return {deck:['Native editable RC project',...cards,'.tran '+stepPs+'p '+stopPs+'p 0 '+stepPs+'p','.save '+vectors.join(' '),'.end',''].join('\n'),vectors,levelV};
}
function rising(times, values, level, after=-Infinity){
 for(let i=1;i<times.length;i++){
  const a=values[i-1],b=values[i];
  if(a<level&&b>=level){
   const crossing=times[i-1]+(times[i]-times[i-1])*(level-a)/(b-a);
   if(crossing>=after)return crossing;
  }
 }
 throw Error('缺少上升交越點');
}
export function readPassiveTransient(wave,{vectors,levelV}){
 const [times,input,output,neighbor]=['time',...vectors].map(n=>wave.data[wave.variableNames.indexOf(n)]?.values);
 if(!times?.length||[input,output,neighbor].some(v=>v?.length!==times.length))throw new Error('波形不完整');
 const start=rising(times,input,levelV),end=rising(times,output,levelV,start);
 return {times,input,output,neighbor,start,end,delayPs:(end-start)*1e12};
}
export async function runPassiveTransient(project){
 const plan=passiveTransientPlan(project);
 return {...readPassiveTransient(await runDeck(plan.deck),plan),deck:plan.deck};
}
