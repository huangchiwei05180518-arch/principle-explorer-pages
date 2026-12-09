import {label,svg,wire} from "./svg.mjs";
import {compareDelay,words} from "./b4-serial-model.mjs";

const cases={run:"每拍接收",pause:"第 3 拍停住"};
const count=words.length;
const hex=n=>n===null?"—":n.toString(16).toUpperCase().padStart(2,"0");
const mid='text-anchor="middle"';
const strong='font-weight="700"';
const teal="#087366";
const field=(key,title,value,options)=>({kind:"select",key,label:title,value:String(value),options});
const caseOptions=Object.entries(cases).map(([value,label])=>({value,label}));
const steps=Array.from({length:count+1},(_,i)=>({value:String(i),label:i?"第 "+i+" 拍":"重設後"}));
function valid(value){return /^[0-8]$/.test(value??"")?Number(value):4;}
export function initial(params){
  const name=params.get("case");
  return {case:Object.hasOwn(cases,name)?name:"run",edge:valid(params.get("edge"))};
}
export function parameters(state){return state;}
export function update(state,key,value){
  if(key==="edge")return {...state,edge:value==="next"?Math.min(count,state.edge+1):value==="prev"?Math.max(0,state.edge-1):valid(value)};
  if(key==="case"&&Object.hasOwn(cases,value))return {...state,case:value};
  return state;
}

const box=(x,y,w,h,fill,stroke="#8da69a")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;
const centers=[62,143,224,305];
function cells(y,values,focused,labels){
  return centers.map((x,i)=>box(x-26,y,52,28,focused===i?"#bde1d5":"#f7f3ea",focused===i?teal:"#8da69a")+
    label(x,y+19,values[i],mid+" "+strong)+label(x,y-5,labels[i],mid)).join("");
}
function overview(sample,edge){
  let body=label(12,21,`Edge ${edge} · In ${hex(sample.word)} · Read ${hex(sample.output)}`,strong);
  body+=label(12,48,"Shift registers")+cells(76,sample.shift.map(hex),sample.accepted?0:-1,["Q3","Q2","Q1","Q0"]);
  for(const x of centers.slice(0,-1))body+=wire(`M${x+26} 90h29m-5-4 5 4-5 4`,teal);
  body+=label(12,132,"Pointer buffer")+cells(160,sample.memory.map(hex),sample.accepted?sample.selected:-1,["W0","W1","W2","W3"]);
  body+=label(12,212,"Next slot: W"+sample.pointer,strong)+label(342,212,sample.accepted?"Accepted":edge?"Hold":"Reset",'text-anchor="end"');
  return svg(362,223,`Edge ${edge}, output ${hex(sample.output)}. Shift ${sample.shift.map(hex).join(" ")}; memory ${sample.memory.map(hex).join(" ")}; next slot W${sample.pointer}.`,body);
}
function connections(){
  let body=label(12,21,"Four 8-bit words · common clock",strong)+cells(60,["DFF","DFF","DFF","DFF"],-1,["Q3","Q2","Q1","Q0"]);
  const arrows=[[10,36],[88,117],[169,198],[250,279],[331,352]];
  for(const [x,end] of arrows)body+=wire(`M${x} 74H${end}m-5-4 5 4-5 4`,teal);
  body+=label(8,54,"SI")+label(350,54,"SO",'text-anchor="end"');
  body+=wire("M35 37H319M76 37V60M157 37V60M238 37V60M319 37V60","#a8462b");
  body+=label(12,41,"CE");
  body+=wire("M36 115H305M62 115V88M143 115V88M224 115V88M305 115V88","#654a89");
  body+=label(10,119,"CLK");
  body+=label(12,153,"Word cell W0",strong)+label(12,177,"EN & W0");
  body+=wire("M99 173H288M126 173V207M288 173V208","#a8462b");
  body+=box(97,207,57,28,"#f7f3ea")+box(198,207,57,28,"#f7f3ea")+
    label(126,227,"MUX",mid)+label(227,227,"DFF",mid)+label(47,214,"Data in",mid)+label(326,213,"Data out",mid);
  body+=wire("M68 221H97m-5-4 5 4-5 4 M154 221H198m-5-4 5 4-5 4 M255 221H280 M301 221H348m-5-4 5 4-5 4",teal);
  body+='<path d="M280 208v26l21-13z" fill="#f7f3ea" stroke="#8da69a"/>';
  body+=label(120,195,"WEN",'text-anchor="end"')+label(281,195,"REN",'text-anchor="end"');
  body+=wire("M208 197v10","#654a89")+label(208,193,"CLK",mid);
  body+=wire("M264 221v27H126v-13m-4 5 4-5 4 5","#654a89");
  body+='<circle cx="264" cy="221" r="2.7" fill="#087366"/>'+
    '<circle cx="126" cy="173" r="2.7" fill="#a8462b"/>'+label(125,269,"Hold feedback",mid);
  return svg(362,281,"Four shift registers with separate shared clock and enable. The selected memory word has a write MUX, DFF, hold feedback and read enable.",body);
}
export function frame(state){
  const enables=words.map((_,i)=>state.case!=="pause"||i!==2);
  const samples=compareDelay(words,enables);
  const sample=samples[state.edge];
  const views=[{id:"compare",label:"逐拍比較",graphic:overview(sample,state.edge)},
    {id:"wiring",label:"資料接線",graphic:connections()}];
  const route="/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"b4-serial",...state});
  return {views,
    controls:[field("case","致能條件",state.case,caseOptions),field("edge","觀察邊緣",state.edge,steps),
      {kind:"buttons",key:"edge",label:"逐拍",options:[{value:"prev",label:"上一步",disabled:state.edge===0},{value:"next",label:"下一步",disabled:state.edge===count}]}],
    readings:[{label:"本拍讀出",value:hex(sample.output)},{label:"資料翻轉：移位／指標字",value:sample.shiftFlips+" ／ "+sample.wordFlips},
      {label:"指標翻轉",value:String(sample.pointerFlips)}],
    note:sample.accepted?"從框出的位置先讀舊字，再寫新字。格內顯示寫入後的值。":"目前沒有讀出。未致能時，資料和指標都保持。",
    exports:[...views.map(view=>({label:"匯出"+view.label,name:"b4-serial-"+view.id+".svg",content:()=>view.graphic})),
      {label:"下載本例資料",name:"b4-serial.json",type:"application/json",content:()=>JSON.stringify({state,route,words,enables,samples},null,2)+"\n"}]};
}
