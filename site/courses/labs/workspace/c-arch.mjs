import {label,svg,wire} from "./svg.mjs";
import {options,evaluate} from "./c-arch-model.mjs";

const modes={ref:"基準",parallel:"雙路平行",pipe:"兩級管線",both:"平行＋管線"};
const costs={0:"講義電容",25:"等效電容＋25%"};
const mid='text-anchor="middle"';
const bold='font-weight="700"';
const ink="#087366";
const box=(x,y,w,h,fill="#eef4ec")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="#537d72"/>`;
const select=(key,title,value,entries)=>({kind:"select",key,label:title,value:String(value),options:Object.entries(entries).map(([value,label])=>({value,label}))});
const field=(value,choices,fallback)=>Object.hasOwn(choices,value)?value:fallback;
export function initial(p){return {arch:field(p.get("arch"),modes,"ref"),overhead:Number(field(p.get("overhead"),costs,"0"))};}
export function parameters(state){return state;}
export function update(state,key,value){
  if(key==="arch"&&Object.hasOwn(modes,value))return {...state,arch:value};
  if(key==="overhead"&&Object.hasOwn(costs,value))return {...state,overhead:Number(value)};
  return state;
}
function datapath(d){
  let body=label(12,20,d.name,bold)+label(388,20,"Lane clock: "+(d.lanes===1?"fref":"fref / 2"),'text-anchor="end"');
  const pipe=d.stages===2,dual=d.lanes===2;
  for(let i=0;i<d.lanes;i++){
    const y=47+i*103;
    for(const [j,dy] of [0,21,51].entries()){
      const port=["A","B","C"][j],rx=9+11*j,v=y+dy;
      if(dual){
        if(i===0)body+=wire(`M${rx} 42V${v+103}`,ink)+label(rx,36,port,mid);
        body+=wire(`M${rx} ${v}H42`,ink)+`<circle cx="${rx}" cy="${v}" r="2.3" fill="${ink}"/>`;
      }else body+=label(12,v+4,port)+wire(`M26 ${v}H42`,ink);
      body+=box(42,v-7,15,14,"#e8e0f0");
    }
    body+=wire(`M57 ${y}H103V${y+10} M57 ${y+21}H103V${y+14}`,ink);
    body+=box(103,y+2,55,31)+label(130,y+22,"F1",mid);
    body+=wire(`M158 ${y+15}H230 M57 ${y+51}H213V${y+36}H230`,ink);
    if(pipe)body+=box(182,y+8,15,14,"#e8e0f0")+box(182,y+44,15,14,"#e8e0f0");
    body+=box(230,y+3,56,45)+label(258,y+30,"F2",mid);
    if(dual)body+=wire(`M286 ${y+24}H314V${i===0?108:132}H333`,ink)+label(303,y+58,"L"+(i+1),mid);
    else body+=wire(`M286 ${y+24}H349m-5-4 5 4-5 4`,ink)+label(364,y+29,"Y");
  }
  if(dual){
    body+=box(333,100,39,40)+label(352,125,"MUX",mid)+wire("M372 121h15m-5-4 5 4-5 4",ink)+label(389,112,"Y");
    body+=wire("M352 173v-33m-4 5 4-5 4 5","#654a89")+label(351,189,"Phase select",mid);
    body+=label(12,221,"Adjacent inputs alternate between L1 and L2");
  }else{
    body+=label(12,137,pipe?"Register C alongside the F1 result":"C goes directly to F2 after input sampling");
  }
  body+=label(12,240,"F1: A + B  ·  F2: compare with C")+label(388,240,"□ Register",'text-anchor="end"');
  return svg(400,248,d.name+". Input A and B enter F1. C is aligned before F2."+ (dual?" Alternate two lanes and multiplex Y.":""),body);
}
function cadence(d){
  const x=t=>83+t*39;
  let body=label(12,20,"Same steady input/output rate",bold);
  body+=label(12,55,"Tick")+label(12,99,"Input")+label(12,151,"Output");
  for(let t=0;t<=7;t++){
    body+=label(x(t),54,t,mid)+wire(`M${x(t)} 64V163`,"#cad8d1");
  }
  for(const [id,y] of [["incoming",78],["outgoing",130]]){
    for(const item of d[id]){
      if(item.tick>7)continue;
      body+=box(x(item.tick)-13,y,26,28,item.lane===1?"#d7eae1":"#eae2f4")+
        label(x(item.tick),y+19,"S"+item.sample,mid);
    }
  }
  body+=label(12,181,"First output: "+d.latency+" Tref");
  body+=label(12,204,"After filling: one output per Tref");
  if(d.lanes===2)body+=box(277,192,12,12,"#d7eae1")+label(294,203,"L1")+box(329,192,12,12,"#eae2f4")+label(346,203,"L2");
  return svg(400,219,"Input and output cadence. First result after "+d.latency+" reference clock periods.",body);
}
export function frame(state){
  const d=evaluate(state.arch,state.overhead);
  const views=[{id:"path",label:"資料路徑",graphic:datapath(d)},{id:"cadence",label:"輸出節拍",graphic:cadence(d)}];
  const route="/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-arch",...state});
  return {views,controls:[select("arch","架構",state.arch,modes),select("overhead","電容條件",state.overhead,costs)],
    readings:[{label:"穩態吞吐",value:"每 Tref 一筆"},{label:"首筆延遲",value:d.latency+" Tref"},
      {label:"動態功耗／面積",value:d.power.toFixed(3)+" ／ "+d.area.toFixed(1)}],
    note:"功耗、面積皆相對講義基準。改電容只重算動態功耗，面積沿用原表，時序採理想節拍。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:"c-arch-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載本例資料",name:"c-arch.json",type:"application/json",content:()=>JSON.stringify({state,route,values:d},null,2)+"\n"}]};
}
