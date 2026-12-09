import {label,svg,wire} from "./svg.mjs";

const modeNames={and:"AND：停在低電位",or:"OR：停在高電位"};
const phaseNames={low:"EN 在 CLK 低時變",high:"EN 在 CLK 高時變"};
const pulseTimes={low:[20,115],high:[60,160]};
const clocks=[40,90,140,190,240,290];
const duration=300;
const green="#087366",orange="#a24928",grid="#c3d1c9";
const middle='text-anchor="middle"';
const bold='font-weight="700"';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.6" fill="#315d54"/>';
const box=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#eef4ef" stroke="#508176"/>';
const option=(key,title,value,entries)=>({kind:"select",key,label:title,value,
  options:Object.entries(entries).map(([value,label])=>({value,label}))});
const route=state=>"/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-clock-gate",...state});
const choice=(value,entries,defaultValue)=>Object.hasOwn(entries,value)?value:defaultValue;

export function initial(params){
  return {mode:choice(params.get("mode"),modeNames,"and"),phase:choice(params.get("phase"),phaseNames,"high")};
}
export function parameters(state){return state;}
export function update(state,key,value){
  if(key==="mode"&&Object.hasOwn(modeNames,value))return {...state,mode:value};
  if(key==="phase"&&Object.hasOwn(phaseNames,value))return {...state,phase:value};
  return state;
}

export function simulate({mode,phase}){
  const clockStart=clocks.filter((_,i)=>i%2===0);
  const [on,off]=pulseTimes[phase];
  const openLevel=mode==="or"?1:0;
  const times=[0,...clocks,on,off].sort((a,b)=>a-b);
  const signals={CLK:[],EN:[],EN_L:[],RAW:[],SAFE:[]};
  let held=0;
  const gate=(clk,en)=>mode==="and"?clk&en:clk|(1-en);
  for(const time of times){
    const clk=clocks.filter(at=>at<=time).length%2;
    const en=Number(on<=time&&time<off);
    if(clk===openLevel)held=en;
    for(const [name,value] of Object.entries({CLK:clk,EN:en,EN_L:held,RAW:gate(clk,en),SAFE:gate(clk,held)})){
      if(signals[name].at(-1)?.[1]!==value)signals[name].push([time,value]);
    }
  }
  const edges=name=>signals[name].slice(1).filter(([,value])=>value===1).map(([time])=>time);
  const rawEdges=edges("RAW"),safeEdges=edges("SAFE");
  return {duration,mode,phase,signals,rawEdges,safeEdges,extraEdges:rawEdges.filter(t=>!clockStart.includes(t))};
}

function circuit(data){
  const or=data.mode==="or";
  let body="";
  for(const [i,y] of [44,127].entries()){
    const latch=i===1;
    body+=label(10,y-28,latch?"SAFE · Latched enable":"RAW · Direct enable",bold)+
      label(10,y-3,"CLK")+label(10,y+21,"EN");
    body+=wire("M45 "+(y-8)+"H237V"+(y-4)+"H264")+
      box(264,y-14,46,38)+label(287,y+9,data.mode.toUpperCase(),middle+" "+bold);
    if(latch){
      body+=wire("M45 "+(y+17)+"H132 M209 "+(y+17)+"H264 M94 "+(y-8)+"V"+(y+41)+"H169V"+(y+28))+
        dot(94,y-8)+box(132,y+7,77,21)+label(170,y+22,or?"High latch":"Low latch",middle+' font-size="13"')+
        label(217,y+39,"EN_L");
    }else body+=wire("M45 "+(y+17)+"H264");
    if(or)body+='<circle cx="258" cy="'+(y+17)+'" r="4" fill="#fffdf7" stroke="#315d54" stroke-width="1.5"/>';
    body+=wire("M310 "+(y+5)+"H357")+box(357,y-10,36,31)+label(375,y+10,"DFF",middle+' font-size="13"')+
      '<path d="M357 '+y+' l6 5 -6 5" fill="none" stroke="#315d54"/>';
  }
  body+=label(315,33,"GCLK",'font-size="13"')+label(315,116,"GCLK",'font-size="13"');
  return svg(400,180,"Direct and latched enable with "+data.mode.toUpperCase()+" gate. Clock fans out to the "+(or?"high":"low")+"-transparent latch."+(or?" The bubble inverts the enable at the OR input.":"")+" The gated clock drives the positive-edge flip-flop.",body);
}

function timing(data){
  const x=time=>69+time*1.055;
  let body=label(386,17,"Time (ps)",'text-anchor="end"');
  for(const time of [0,50,100,150,200,250,300]){
    body+=wire("M"+x(time)+" 27V186",grid,'stroke-dasharray="2 3"')+label(x(time),205,time,middle);
  }
  for(const [i,[name,events]] of Object.entries(data.signals).entries()){
    const baseline=44+i*34;
    let path="M"+x(0)+" "+(baseline-events[0][1]*13);
    for(const [time,value] of events.slice(1))path+="H"+x(time)+"V"+(baseline-value*13);
    body+=label(8,baseline-2,name,i>=3?bold:"")+wire(path+"H"+x(duration),name==="RAW"?orange:green,'style="stroke-width:2.2"');
    if(name==="RAW")for(const time of data.extraEdges){
      body+='<circle cx="'+x(time)+'" cy="'+(baseline-13)+'" r="4" fill="#fffdf7" stroke="'+orange+'" stroke-width="2"/>';
    }
  }
  if(data.extraEdges.length)body+=label(8,225,"○ Extra rising edge",'fill="'+orange+'"');
  return svg(400,232,"Clock gating waveform. Direct gate rising edges "+data.rawEdges.join(", ")+" ps. Latched gate rising edges "+data.safeEdges.join(", ")+" ps.",body);
}

export function frame(state){
  const d=simulate(state);
  const views=[{id:"waveform",label:"波形",graphic:timing(d)},{id:"circuit",label:"接線",graphic:circuit(d)}];
  const rise=edges=>edges.length?edges.join("、")+" ps":"無";
  const file="c-clock-gate-"+state.mode+"-"+state.phase;
  return {views,controls:[option("mode","閘控方式",state.mode,modeNames),option("phase","EN 變動時的時鐘電位",state.phase,phaseNames)],
    readings:[{label:"直接接 EN 的正緣",value:rise(d.rawEdges)},{label:"先鎖住 EN 的正緣",value:rise(d.safeEdges)}],
    note:d.extraEdges.length?"圈起來的 "+rise(d.extraEdges)+" 在原 CLK 沒有正緣，可能多觸發一次。":"觀察 RAW 和 SAFE：兩者的每個正緣都對齊原 CLK。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:file+"-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載時序與設定",name:file+".json",type:"application/json",content:()=>JSON.stringify({route:route(state),...d},null,2)+"\n"}]};
}
