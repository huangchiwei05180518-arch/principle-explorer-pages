// 定義 → ngspice → 波形、量測、測項結果。瀏覽器和發布前的腳本走同一份程式。
import {simulate} from '../cmos/spice-session.mjs';
import {crossings} from '../circuit/wave-measure.mjs';
import {parseEdge,partName,position,probed,toDeck} from './definition.mjs';
let serial=0;
async function solve(circuit,options){
 const title='elab '+(++serial), deck=toDeck(circuit,{...options,title});
 const {result,errors}=await simulate(deck,{timeout:20000});
 // 網表有誤時引擎可能交回別的結果，用標題確認這份波形真的屬於這次模擬。
 const own=/^Title: *(.*)$/m.exec(result.header??'')?.[1].trim();
 const detail=errors.map(line=>line.trim()).filter(line=>line&&!/^note/i.test(line)).slice(0,2).join(' ');
 if(own!==title)throw Error('這個接線算不出結果。'+(detail?'引擎訊息：'+detail:''));
 const columns=new Map(result.data.map(column=>[column.name.toLowerCase(),column.values]));
 const column=name=>columns.get(name.toLowerCase())??(()=>{throw Error('模擬結果缺少 '+name+'。');})();
 const values={};
 for(const net of circuit.nets)values[`v(${net})`]=net==='0'?null:column(`v(${net})`);
 for(const part of circuit.parts)if(part.kind.endsWith('mos'))values[`id(${part.id})`]=column(`i(@${partName(part)}[id])`);
 if(!options?.vector)for(const part of probed(circuit))values[`i(${part.id})`]=column(`i(@${partName(part)}[i])`);
 for(const [name,list] of Object.entries(values))if(list&&!list.every(Number.isFinite))throw Error(name+' 沒有收斂。');
 return {deck,values,columns};
}
export async function transient(circuit){
 const {deck,values,columns}=await solve(circuit);
 const t=columns.get('time');
 if(!t||t.at(-1)<circuit.stop*(1-1e-6))throw Error('模擬提早停止，波形不完整。');
 for(const net of circuit.nets)values[`v(${net})`]??=t.map(()=>0);
 return {circuit,deck,t,values};
}
// 直流掃描的結果和波形同一個形狀，只是橫軸 t 放的是輸入電壓。
async function sweep(circuit){
 const {deck,values,columns}=await solve(circuit), {step}=circuit.dc, t=columns.get('v-sweep')??columns.get('v(v-sweep)');
 if(!t||Math.abs(t[0]-circuit.start)>step/2||Math.abs(t.at(-1)-circuit.stop)>step/2)throw Error('直流掃描提早停止，曲線不完整。');
 for(const net of circuit.nets)values[`v(${net})`]??=t.map(()=>0);
 return {circuit,deck,t,values};
}
export const waveform=circuit=>circuit.dc?sweep(circuit):transient(circuit);
export function interpolate(wave,trace,time){
 const {t}=wave, values=wave.values[trace];
 let lo=0,hi=t.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(t[mid]<=time)lo=mid;else hi=mid;}
 const share=t[hi]===t[lo]?0:Math.min(1,Math.max(0,(time-t[lo])/(t[hi]-t[lo])));
 return values[lo]+(values[hi]-values[lo])*share;
}
const UNIT={ps:1e12,ns:1e9,V:1,uA:1e6};
// 交越點必須剛好一個；沒有或太多都算量不到，不挑一個充數。
function crossing(wave,edge){
 const {net,direction,level}=parseEdge(edge), found=crossings(wave.t,wave.values[`v(${net})`],level,direction,wave.circuit.start,wave.circuit.stop);
 if(found.length!==1)throw Object.assign(Error(`${net} 在 ${level} V ${direction==='rise'?'上升':'下降'}交越 ${found.length} 次，應該剛好一次。`),{none:!found.length});
 return found[0];
}
// 回傳 {value,text,points}，量不到時是 {error}；整段都沒有跨越門檻時另有 none:true，那可能就是正確的結果。
export function measure(wave,name){
 const spec=wave.circuit.measures[name];
 try{
  let value,points=[];
  if(spec.from){points=[crossing(wave,spec.from),crossing(wave,spec.to)];value=points[1]-points[0];}
  else if(spec.cross){points=[crossing(wave,spec.cross)];value=points[0];}
  else if(spec.of)value=interpolate(wave,spec.of,position(wave.circuit,spec.at));
  else if(spec.min){
   const [from,to]=spec.within.map(value=>position(wave.circuit,value));
   value=Math.min(interpolate(wave,spec.min,from),interpolate(wave,spec.min,to),...wave.values[spec.min].filter((_,i)=>wave.t[i]>=from&&wave.t[i]<=to));
  }
  else value=wave.values[spec.peak].reduce((peak,item)=>Math.abs(item)>Math.abs(peak)?item:peak,0);
  value*=UNIT[spec.unit];
  return {value,text:value.toFixed(spec.digits??1).replace(/^-(?=0(\.0*)?$)/,''),unit:spec.unit,points};
 }catch(error){return {error:error.message,...(error.none&&{none:true})};}
}
// 靜態判讀：低於 0.2 VDD 算 0，高於 0.8 VDD 算 1，中間不判。
export const logic=(volt,vdd)=>volt<.2*vdd?0:volt>.8*vdd?1:null;
export const inputsOf=circuit=>circuit.stimuli.filter(item=>!circuit.supply.includes(item.p)).map(item=>item.p);
async function runVectors(circuit,rows){
 const inputs=inputsOf(circuit), output=[];
 for(const row of rows){
  const vector=Object.fromEntries(inputs.map(net=>[net,row[net]??0]));
  const {values}=await solve(circuit,{vector});
  const checks=Object.entries(row).filter(([net])=>!inputs.includes(net)).map(([net,want])=>{
   const volt=net==='0'?0:values[`v(${net})`][0], got=logic(volt,circuit.process.vdd);
   return {net,want,got,volt,pass:want!==null&&got===want};
  });
  output.push({vector,checks,pass:checks.length>0&&checks.every(check=>check.pass)});
 }
 return output;
}
// build(overrides) 回傳代入參數後的電路。測項的 at 會蓋過讀者目前的參數。
export async function runTests(tests,build){
 const report=[];
 for(const test of tests){
  const entry={name:test.name,why:test.why,pass:false,rows:[]};
  try{
   if(test.vectors){
    entry.rows=await runVectors(build(test.at),test.vectors);
    const bad=entry.rows.find(row=>!row.pass), check=bad?.checks.find(item=>!item.pass);
    if(bad)entry.detail=`${Object.entries(bad.vector).map(([net,value])=>`${net}＝${value}`).join('、')} 時，`+(!check?'沒有要檢查的輸出。':check.want===null?`${check.net} 還沒填預期值。`:`${check.net} 應為 ${check.want}，實際 ${check.got??'未定'}（${check.volt.toFixed(2)} V）。`);
   }else if(test.expect){
    const wave=await waveform(build(test.at));
    entry.rows=Object.entries(test.expect).map(([name,limits])=>{const got=measure(wave,name), label=wave.circuit.measures[name].label??name;return limits?{name:label,lo:limits[0],hi:limits[1],...got,pass:!got.error&&got.value>=limits[0]&&got.value<=limits[1]}:{name:label,quiet:true,...got,pass:got.none===true};});
    const bad=entry.rows.find(row=>!row.pass);
    if(bad)entry.detail=bad.quiet?`${bad.name}應該沒有跨越。`+(bad.error??`實際 ${bad.text} ${bad.unit}。`):bad.error??`${bad.name}應在 ${bad.lo}～${bad.hi} ${bad.unit}，實際 ${bad.text} ${bad.unit}。`;
   }else{
    const {measure:name,param,values,ratio}=test.trend;
    for(const value of values){const got=measure(await waveform(build({...test.at,[param]:value})),name);entry.rows.push({at:value,...got,pass:!got.error&&(!entry.rows.length||got.value>entry.rows.at(-1).value)});}
    const bad=entry.rows.find(row=>!row.pass), times=entry.rows.at(-1).value/entry.rows[0].value;
    entry.ratio=times;
    if(bad)entry.detail=bad.error??`${param}＝${bad.at} 時量到的值沒有變大。`;
    else if(ratio&&!(times>=ratio[0]&&times<=ratio[1]))entry.detail=`頭尾相差 ${times.toFixed(2)} 倍，應在 ${ratio[0]}～${ratio[1]} 倍。`;
   }
   entry.pass=!entry.detail;
  }catch(error){entry.detail=error.message;}
  report.push(entry);
 }
 return report;
}
