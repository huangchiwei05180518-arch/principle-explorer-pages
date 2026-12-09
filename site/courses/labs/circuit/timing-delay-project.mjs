import {validate} from './project.mjs?v=u7-4bit-1';
const logic={BUF:a=>a,OUTPUT:a=>a,NOT:a=>1-a,AND:(a,b)=>a&b,OR:(a,b)=>a|b,XOR:(a,b)=>a^b,
 NAND:(a,b)=>1-(a&b),NOR:(a,b)=>1-(a|b),MUX:(a,b,s)=>s?b:a};
const time=(n,min=0)=>Number.isInteger(n)&&n>=min&&n<=50000;
function valueAt(s,t){let v=s.initial;for(const e of s.events){if(e.time>t)break;v=e.value;}return v;}
// Exact integer ps avoids floating ties. Fixed (transport) delay preserves pulses.
export function twoVectorDelay(project,{a,b,observe,site,aTime,bTime,gateDelay,extra,sample}){
 const {ins,sorted}=validate(project,true);
 const inputs=new Set(ins.map(n=>n.id)), nodes=new Set(sorted.map(n=>n.id));
 if(!inputs.has(a)||!inputs.has(b)||a===b)throw Error('請選兩個不同的電路輸入。');
 if(!nodes.has(site)||!nodes.has(observe))throw Error('故障位置與觀測訊號必須在目前電路內。');
 if(!time(aTime)||bTime!==null&&!time(bTime)||!time(gateDelay)||!time(extra,1)||!time(sample))throw Error('延遲及取樣必須是範圍內的整數 ps（額外延遲大於 0）。');
 function run(fault){
  const trace=new Map();
  for(const n of sorted){
   const delta=(n.type==='INPUT'||n.type==='OUTPUT'?0:gateDelay)+(fault&&n.id===site?extra:0);
   if(n.type==='INPUT'){
    const t=n.id===a?aTime:n.id===b?bTime:null;
    const initial=n.id===a?0:n.id===b?Number(t===null):project.bits[n.id];
    trace.set(n.id,{initial,events:t===null?[]:[{time:t+delta,value:1}]});continue;
   }
   const source=n.pins.map(p=>trace.get(p)),evaluate=logic[n.type];
   const options=[...new Set(source.flatMap(s=>s.events.map(e=>e.time)))].sort((a,b)=>a-b);
   let current=evaluate(...source.map(s=>s.initial));const initial=current,events=[];
   for(const t of options){
    const result=evaluate(...source.map(s=>valueAt(s,t)));
    if(result!==current){events.push({time:t+delta,value:result});current=result;}
   }
   trace.set(n.id,{initial,events});
  }
  return trace;
 }
 const good=run(false),faulty=run(true);
 const normal=good.get(observe),slow=faulty.get(observe),result=[valueAt(normal,sample),valueAt(slow,sample)];
 return {a:good.get(a),b:good.get(b),normal,slow,result,detected:result[0]!==result[1]};
}
