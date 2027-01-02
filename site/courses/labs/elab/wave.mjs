// 波形圖。waves 是同一電路在不同參數下的結果；同一訊號不隨參數變時只畫一次。
import {seconds} from './definition.mjs';
import {interpolate,measure} from './simulate.mjs';
import {dot,label,line,sheet,MUTED} from './svg.mjs';
const INPUT='#4b6a9b', OUTPUTS=['#b4540a','#7a2f8f','#1c7a5c','#8a1f3c'], DASH=[undefined,'8 4','2 4','10 3 2 3'];
const short=text=>text.replace(/^v\(|^id\(|\)$/g,'');
export function waveSvg(waves,{traces,window,marks=[],alt,names=[''],width=360,height=252,cursor}={}){
 const [from,to]=window.map(seconds), circuit=waves[0].circuit, vdd=circuit.process.vdd;
 const inputs=new Set(circuit.stimuli.map(item=>`v(${item.p})`)), volts=traces.filter(trace=>trace.startsWith('v('));
 // 圖例放不下就換行，繪圖區往下讓。
 const key=[], wide=text=>38+text.length*8.2;
 let keyX=78,keyRow=0;
 const place=(text,stroke,dash)=>{if(keyX>78&&keyX+wide(text)>width){keyX=78;keyRow++;}key.push({text,stroke,dash,x:keyX,y:12+keyRow*18});keyX+=wide(text);};
 let color=0;
 const curves=volts.flatMap(trace=>{
  const isInput=inputs.has(trace), own=isInput?0:color++;
  return waves.slice(0,isInput?1:undefined).map((wave,index)=>{
   const turn=waves.length===1?own:index, stroke=isInput?INPUT:OUTPUTS[turn%OUTPUTS.length], dash=isInput?undefined:DASH[turn%DASH.length];
   place(short(trace)+(isInput||!names[index]?'':' · '+names[index]),stroke,dash);
   return {trace,wave,stroke,dash};
  });
 });
 const left=40,right=width-12,top=34+keyRow*18,bottom=height-36, X=t=>left+(right-left)*(t-from)/(to-from), Y=v=>bottom-(bottom-top)*(v+.1)/(vdd+.2);
 const span=to-from, NS=1e9;
 const rough=span/4, power=10**Math.floor(Math.log10(rough)), step=[1,2,2.5,5,10].map(k=>k*power).find(value=>value>=rough*.999);
 const digits=Math.max(0,-Math.floor(Math.log10(step*NS)+1e-9)+(step/power===2.5?1:0));
 let body='',ticks='';
 for(const v of [0,vdd/2,vdd])body+=line([[left,Y(v)],[right,Y(v)]],{stroke:v===vdd/2?'#8995a6':'#d9e2dd','stroke-width':1,'stroke-dasharray':v===vdd/2?'5 4':undefined})+label(left-6,Y(v)+4,v.toFixed(1),{'text-anchor':'end','font-size':12,fill:MUTED});
 for(let t=Math.ceil(from/step-1e-6)*step;t<=to+step*1e-6;t+=step)ticks+=line([[X(t),bottom],[X(t),bottom+4]],{stroke:MUTED,'stroke-width':1})+label(X(t),bottom+17,(t*NS).toFixed(digits),{'text-anchor':'middle','font-size':12,fill:MUTED});
 body+=ticks+label(right,height-5,'時間（ns）',{'text-anchor':'end','font-size':12,fill:MUTED})+label(left,height-5,'教學參數，非製程資料',{'font-size':12,fill:MUTED})+label(4,16,'電壓（V）',{'font-size':12,fill:MUTED});
 for(const {trace,wave,stroke,dash} of curves){
  const {t}=wave, values=wave.values[trace], at=(time,volt)=>[X(time),Y(Math.min(vdd+.1,Math.max(-.1,volt)))], points=[at(from,interpolate(wave,trace,from))];
  for(let i=0;i<t.length;i++)if(t[i]>from&&t[i]<to)points.push(at(t[i],values[i]));
  points.push(at(to,interpolate(wave,trace,to)));
  body+=line(points,{stroke,'stroke-width':2.4,'stroke-dasharray':dash,'data-trace':trace});
 }
 const values=[];
 for(const mark of marks)waves.forEach((wave,index)=>{
  const got=measure(wave,mark);
  if(got.error||got.points.some(time=>time<from||time>to))return;
  const level=vdd/2;
  body+=got.points.map((time,i)=>dot(X(time),Y(level),{r:4.4,fill:i?(waves.length===1?OUTPUTS[0]:OUTPUTS[index%OUTPUTS.length]):INPUT,stroke:'#fff','stroke-width':1.4})).join('');
  values.push({mark,index,...got});
 });
 if(cursor!==undefined&&cursor>=from&&cursor<=to)body+=line([[X(cursor),top-6],[X(cursor),bottom]],{stroke:'#222','stroke-width':1.3,class:'cursor'});
 for(const {text,stroke,dash,x,y} of key)body+=line([[x,y],[x+20,y]],{stroke,'stroke-width':2.6,'stroke-dasharray':dash})+label(x+25,y+4,text,{'font-size':13});
 return {svg:sheet(width,height,alt??circuit.title+'的波形',body),values,x:X,range:[from,to]};
}
