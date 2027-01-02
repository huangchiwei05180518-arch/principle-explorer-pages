// 波形圖。waves 是不同參數或不同條件下的結果；輸入在各次都相同時只畫一次。
import {COLORS,parseEdge,position} from './definition.mjs';
import {interpolate,measure} from './simulate.mjs';
import {dot,label,line,sheet,thin,MUTED} from './svg.mjs';
const INPUT='#4b6a9b', INPUTS=[INPUT,'#2a9fb8','#9aa4b2'], OUTPUTS=Object.values(COLORS), GRAY='#77837f', DASH=[undefined,'8 4','2 4','10 3 2 3'];
const short=text=>text.replace(/^v\(|^id\(|\)$/g,'');
export function waveSvg(waves,{traces,window,marks=[],alt,names=[''],title,relative,colors={},width=360,height=252,shown,cursor,at=[],rows=false,labels={}}={}){
 // 直流掃描的橫軸是輸入電壓，其餘畫法和波形相同。
 const circuit=waves[0].circuit, {dc}=circuit, [from,to]=window.map(value=>position(circuit,value)), vdd=circuit.process.vdd;
 const head=title?20:0, inputs=new Set(circuit.stimuli.map(item=>`v(${item.p})`)), volts=traces.filter(trace=>rows||trace.startsWith('v('));
 // 分列的圖可以放電流，單位 µA，所有電流共用同一個刻度。labels 換掉圖上的名稱。
 const current=trace=>trace.startsWith('id('), valueAt=(wave,trace,time)=>interpolate(wave,trace,time)*(current(trace)?1e6:1), nameOf=trace=>labels[short(trace)]??short(trace), flows=volts.some(current);
 // 圖例放不下就換行，繪圖區往下讓。
 const key=[], wide=text=>38+[...text].reduce((sum,char)=>sum+(char>'\u2e7f'?13.2:8.2),0);
 let keyX=78,keyRow=0;
 const place=(text,stroke,dash)=>{if(rows)return;if(keyX>78&&keyX+wide(text)>width){keyX=78;keyRow++;}key.push({text,stroke,dash,x:keyX,y:12+head+keyRow*18});keyX+=wide(text);};
 const spice=(wave,trace)=>wave.circuit.stimuli.find(item=>`v(${item.p})`===trace)?.spice, several=volts.filter(trace=>!inputs.has(trace)).length>1, split=several&&waves.length>1;
 let color=0,input=0;
 const faint=waves.length===1&&Object.values(colors).includes('gray'); // 輸入畫成灰色虛線時，輸出都用實線，才不會混淆。
 const curves=volts.flatMap(trace=>{
  const isInput=inputs.has(trace), own=isInput?input++:color++, same=isInput&&waves.every(wave=>spice(wave,trace)===spice(waves[0],trace));
  return waves.slice(0,same?1:undefined).map((wave,index)=>{
   const turn=waves.length===1?own:index; // 比較多次、又有多個輸出時：顏色分訊號，線型分哪一次。
   const gray=colors[trace]==='gray', stroke=gray?GRAY:isInput&&!colors[trace]?INPUTS[own%INPUTS.length]:COLORS[colors[trace]]??OUTPUTS[(several?own:turn)%OUTPUTS.length], dash=gray?'5 4':same||faint||rows&&waves.length===1?undefined:DASH[turn%DASH.length];
   if(!split)place(nameOf(trace)+(same||!names[index]?'':' · '+names[index]),stroke,dash);
   else if(!index)place(nameOf(trace),stroke);
   return {trace,wave,stroke,dash};
  });
 });
 // 訊號和條件都不只一個時，圖例分兩段：先列顏色代表的訊號，再列線型代表的條件。
 if(split)waves.forEach((_,index)=>{if(names[index])place(names[index],MUTED,DASH[index%DASH.length]);});
 height+=Math.max(0,keyRow-1)*18;
 if(rows)height=Math.max(height,head+70+volts.length*52);
 const above=at.length&&(!rows||flows)?14:0;height+=above;
 const left=rows?40+Math.max(...volts.map(trace=>nameOf(trace).length))*10+(flows?8:0):40,right=width-12,top=34+head+keyRow*18+above,bottom=height-36, X=t=>left+(right-left)*(t-from)/(to-from);
 // 電壓軸平常是 −0.1 V 到電源加 0.1 V；波形超出就往外延，不把下探或過衝截平。
 let least=0,most=vdd;
 const samples=curves.map(({trace,wave})=>[[from,valueAt(wave,trace,from)],...Array.from(wave.t,(t,i)=>[t,wave.values[trace][i]*(current(trace)?1e6:1)]).filter(([t])=>t>from&&t<to),[to,valueAt(wave,trace,to)]]);
 // 電流刻度取 1、2、5 開頭的整數，蓋得住最大的電流。
 const peak=Math.max(0,...samples.filter((_,index)=>current(curves[index].trace)).flat().map(([,value])=>Math.abs(value))), ten=10**Math.floor(Math.log10(peak||1)), amps=[1,2,5,10].map(k=>k*ten).find(value=>value>=peak);
 for(const [index,points] of samples.entries())if(!current(curves[index].trace))for(const [,volt] of points){least=Math.min(least,volt);most=Math.max(most,volt);}
 const low=least<-.1?least-.05:-.1, high=most>vdd+.1?most+.05:vdd+.1;
 const Y=v=>bottom-(bottom-top)*(v-low)/(high-low), levels=[0,vdd/2,vdd];
 for(let v=-.5;v>=low;v-=.5)levels.push(v);
 for(let v=vdd+.5;v<=high;v+=.5)levels.push(v);
 // 分列時每條訊號各有自己的一列和 0 V、電源兩條刻度，不互相蓋住。
 const pitch=(bottom-top)/volts.length, lane=(trace,v)=>top+pitch*(volts.indexOf(trace)+1)-10-(pitch-20)*(current(trace)?v/amps:(v-Math.min(0,least))/(Math.max(vdd,most)-Math.min(0,least))), spot=(trace,v)=>rows?lane(trace,v):Y(v);
 const span=to-from, NS=dc?1:relative?1e12:1e9, zero=relative?measure(waves[0],marks[0]).points[0]:0;
 const rough=span/4, power=10**Math.floor(Math.log10(rough)), step=[1,2,2.5,5,10].map(k=>k*power).find(value=>value>=rough*.999);
 const digits=Math.max(0,-Math.floor(Math.log10(step*NS)+1e-9)+(step/power===2.5?1:0));
 let body='',ticks='';
 if(rows)for(const trace of volts){const full=current(trace)?amps:vdd;body+=label(4,(lane(trace,0)+lane(trace,full))/2+5,nameOf(trace),{'font-weight':700});for(const v of [0,full])body+=line([[left,lane(trace,v)],[right,lane(trace,v)]],{stroke:'#d9e2dd','stroke-width':1})+label(left-6,lane(trace,v)+4,current(trace)?String(v):v.toFixed(1),{'text-anchor':'end','font-size':12,fill:MUTED});}
 else for(const v of levels)body+=line([[left,Y(v)],[right,Y(v)]],{stroke:v===vdd/2?'#8995a6':'#d9e2dd','stroke-width':1,'stroke-dasharray':v===vdd/2?'5 4':undefined})+label(left-6,Y(v)+4,v.toFixed(1).replace('-','−'),{'text-anchor':'end','font-size':12,fill:MUTED});
 for(let t=zero+Math.ceil((from-zero)/step-1e-6)*step;t<=to+step*1e-6;t+=step)ticks+=line([[X(t),bottom],[X(t),bottom+4]],{stroke:MUTED,'stroke-width':1})+label(X(t),bottom+17,((t-zero)*NS).toFixed(digits).replace(/^-(?=0(\.0*)?$)/,''),{'text-anchor':'middle','font-size':12,fill:MUTED});
 body+=ticks+label(right,height-5,dc?`輸入 ${dc.net}（V）`:relative?'相對輸入穿越 0.9 V（ps）':'時間（ns）',{'text-anchor':'end','font-size':12,fill:MUTED})+label(left,height-5,'教學參數，非製程資料',{'font-size':12,fill:MUTED})+label(4,16+head,dc?'輸出（V）':'電壓（V）'+(flows?'、電流（µA）':''),{'font-size':12,fill:MUTED})+(title?label(4,15,title,{'font-weight':700}):'');
 for(const [index,{trace,stroke,dash}] of curves.entries()){
  body+=line(thin(samples[index].map(([time,volt])=>[X(time),spot(trace,volt)])),{stroke,'stroke-width':2.4,'stroke-dasharray':dash,'data-trace':trace});
 }
 // 取樣時刻：直的虛線，加上輸出當時的電壓。
 for(const time of at){
  const t=position(circuit,time);
  body+=line([[X(t),top-4],[X(t),bottom]],{stroke:MUTED,'stroke-width':1.4,'stroke-dasharray':'4 4','data-at':time})+label(X(t),top-9,dc?`${t} V`:`${Number((t*1e9).toFixed(3))} ns`,{'text-anchor':'middle','font-size':12,fill:MUTED});
  for(const {trace,wave,stroke} of curves)if(!inputs.has(trace))body+=dot(X(t),spot(trace,valueAt(wave,trace,t)),{r:4.4,fill:stroke,stroke:'#fff','stroke-width':1.4});
 }
 const values=[], strokeOf=(edge,index)=>{const own=curves.filter(curve=>curve.trace===`v(${parseEdge(edge).net})`);return (own.find(curve=>curve.wave===waves[index])??own[0])?.stroke??INPUT;};
 for(const mark of marks)waves.forEach((wave,index)=>{
  const got=measure(wave,mark);
  if(got.error||got.points.some(time=>time<from||time>to))return;
  const level=vdd/2;
  body+=got.points.map((time,i)=>dot(X(time),Y(level),{r:4.4,fill:strokeOf(i?wave.circuit.measures[mark].to:wave.circuit.measures[mark].from,index),stroke:'#fff','stroke-width':1.4})).join('');
  values.push({mark,index,...got});
 });
 if(cursor!==undefined&&cursor>=from&&cursor<=to)body+=line([[X(cursor),top-6],[X(cursor),bottom]],{stroke:'#222','stroke-width':1.3,class:'cursor'});
 for(const {text,stroke,dash,x,y} of key)body+=line([[x,y],[x+20,y]],{stroke,'stroke-width':2.6,'stroke-dasharray':dash})+label(x+25,y+4,text,{'font-size':13});
 return {svg:sheet(width,height,alt??circuit.title+'的波形',body,shown),values,x:X,range:[from,to]};
}
