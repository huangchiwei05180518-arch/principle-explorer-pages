import {label,svg,wire} from "./svg.mjs";

const patterns={
  mixed:{title:"混合資料 · 平手追蹤",words:[0,255,240,0,15,255]},
  full:{title:"00 與 FF 交替",words:[0,255,0,255,0]},
};
const center='text-anchor="middle"', bold='font-weight="700"';
const green="#087366", gray="#aabdb4", purple="#71538b";
const hex=n=>n.toString(16).toUpperCase().padStart(2,"0");
const count=n=>n.toString(2).replaceAll("0","").length;
const box=(x,y,w,h,fill="#eaf2ee")=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+gray+'"/>';
const text=(x,y,value)=>label(x,y,value,center);

export function encode(previous,invBefore,data){
  const h=count(previous^data);
  const costs=[h+invBefore,8-h+1-invBefore];
  const inv=Number(costs[1]<costs[0]);
  const bus=inv?(data^255):data;
  return {previous,invBefore,data,h,costs,inv,bus,decoded:inv?(bus^255):bus,dataFlips:count(previous^bus),flagFlips:inv^invBefore};
}
export function simulate(pattern){
  let bus=0,inv=0,data=0;
  const rows=patterns[pattern].words.map(word=>{
    const row={...encode(bus,inv,word),direct:count(data^word)};
    ({bus,inv,data}=row);
    return row;
  });
  const sum=key=>rows.reduce((n,row)=>n+row[key],0);
  return {rows,totals:{direct:sum("direct"),data:sum("dataFlips"),flag:sum("flagFlips")}};
}
const valid=(pattern,beat)=>Number.isInteger(beat)&&beat>=1&&beat<=patterns[pattern].words.length;
export function initial(query){
  const pattern=Object.hasOwn(patterns,query.get("pattern"))?query.get("pattern"):"mixed";
  const beat=Number(query.get("beat"));
  return {pattern,beat:valid(pattern,beat)?beat:3};
}
export function parameters(state){return state;}
export function update(state,key,value){
  if(key==="pattern"&&Object.hasOwn(patterns,value))return {pattern:value,beat:3};
  if(key==="beat"&&valid(state.pattern,Number(value)))return {...state,beat:Number(value)};
  return state;
}

export function circuit(){
  let body=label(12,18,"Transmitter",bold)+label(330,18,"Receiver",bold);
  body+=text(28,36,"D[7:0]")+wire("M13 43H84 M62 43V105H84")+
    '<circle cx="62" cy="43" r="2.5" fill="'+green+'"/>';
  body+=box(84,27,80,30)+text(124,47,"XOR bank")+
    box(84,87,80,52)+text(124,109,"Compare")+text(124,128,"two costs");
  body+=box(215,27,58,105)+text(244,74,"Output")+text(244,93,"register");
  body+=wire("M164 43H215 M164 106H215",green)+wire("M194 106V64H124V57",purple)+
    '<circle cx="194" cy="106" r="2.5" fill="'+purple+'"/>';
  body+=wire("M273 43H317V69H335 M273 106H317V95H335",green)+
    label(277,37,"BUS")+label(280,101,"INV")+box(335,56,46,55)+text(358,88,"XOR")+
    wire("M381 83H396",green)+text(389,72,"D′");
  body+=wire("M244 132V164H127V139",purple)+label(139,185,"Previous BUS + INV");
  return svg(400,198,"The transmitter compares both costs against the previously transmitted BUS and INV in the output register. Conditional XOR sends BUS and INV to the receiver for decoding.",body);
}

function timeline(data,beat){
  const x=i=>107+i*48;
  let body=label(10,17,"Beat",bold);
  for(const [i,row] of data.rows.entries()){
    const gx=x(i);
    if(i+1===beat)body+=box(gx-19,23,38,147,"#dbefe4");
    body+=text(gx,17,i+1)+text(gx,47,hex(row.data))+text(gx,76,hex(row.bus))+
      text(gx,105,row.inv)+text(gx,136,row.dataFlips+"+"+row.flagFlips)+text(gx,160,hex(row.decoded));
  }
  for(const [name,y] of [["Original D",47],["Sent BUS",76],["Sent INV",105],["Bit flips",136],["Decoded D′",160]])
    body+=label(10,y,name,bold);
  body+=label(10,189,"Hex data · Bit flips = BUS + INV");
  return svg(400,198,"Sent bus and invert flag per beat, including both kinds of bit flips. Decoded data matches original data in every beat.",body);
}
const select=(key,label,value,options)=>({kind:"select",key,label,value:String(value),options});
export function frame(state){
  const data=simulate(state.pattern),row=data.rows[state.beat-1];
  const views=[{id:"timeline",label:"逐拍比較",graphic:timeline(data,state.beat)},{id:"circuit",label:"接線",graphic:circuit()}];
  const route="/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-bus-invert",...state});
  const stem="c-bus-invert-"+state.pattern;
  return {views,controls:[
    select("pattern","資料序列",state.pattern,Object.entries(patterns).map(([value,p])=>({value,label:p.title}))),
    select("beat","觀察拍數",state.beat,data.rows.map((_,i)=>({value:String(i+1),label:"第 "+(i+1)+" 拍"})))],
    readings:[{label:"本拍送原值／反相",value:row.costs.join(" ／ ")+" 次"},
      {label:"本拍 INV",value:String(row.inv)},
      {label:"全序列直接／編碼",value:data.totals.direct+" ／ "+(data.totals.data+data.totals.flag)+" 次"}],
    note:"本拍拿前次實際送出的 BUS 與 INV 計算。讀值把旗標的翻轉也算進去。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:stem+"-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載資料與設定",name:stem+".json",type:"application/json",content:()=>JSON.stringify({route,...data},null,2)+"\n"}]};
}
