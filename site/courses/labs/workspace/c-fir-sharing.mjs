import {label,svg,wire} from "./svg.mjs";

const words=[0,7,31,32,64,255], mask=(1<<14)-1;
const green="#087366", purple="#71538b", gray="#aabdb4";
const center='text-anchor="middle"', bold='font-weight="700"';
const text=(x,y,value)=>label(x,y,value,center);
const box=(x,y,w,h,value,reg=false)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(reg?"#eee7f3":"#edf4ef")+'" stroke="'+gray+'"/>'+text(x+w/2,y+h/2+5,value);
const join=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.6" fill="'+green+'"/>';

function csa([a,b],c){
  return [(a^b^c)&mask,(((a&b)|(a&c)|(b&c))<<1)&mask];
}
const resolve=([s,c])=>(s+c)&mask;

export function simulate(x,previous){
  const zero=[0,0];
  const source=3*x;
  const expandedRegister=csa(csa(zero,64*previous),-16*previous);
  const sharedRegister=csa(zero,48*previous);
  const expandedResult=csa(csa(expandedRegister,4*x),-x);
  const sharedResult=csa(sharedRegister,source);
  const expanded=resolve(expandedResult),shared=resolve(sharedResult);
  const localEarly=(x>>1)-(x>>3);
  return {x,previous,source,expandedRegister,sharedRegister,expandedResult,sharedResult,expanded,shared,
    output:shared>>7,earlyExpanded:(x>>5)-(x>>7),earlyShared:localEarly>>4};
}

export function expandedDiagram(d){
  let body=label(12,18,"Separate shift terms",bold)+label(12,43,"x[n]")+text(162,34,d.x);
  body+=wire("M44 39H286",green);
  for(const [x,title] of [[61,"+64x"],[116,"−16x"],[231,"+4x"],[286,"−x"]]){
    body+=wire("M"+x+" 39V56 M"+x+" 74V89",green)+join(x,39)+text(x,68,title);
  }
  body+=wire("M14 104H40 M82 104H95 M137 104H152 M196 104H210 M252 104H265 M307 104H323",purple)+wire("M367 104H391",green)+
    box(40,89,42,30,"CSA")+box(95,89,42,30,"CSA")+box(152,89,44,30,"z⁻¹",true)+
    box(210,89,42,30,"CSA")+box(265,89,42,30,"CSA")+box(323,89,44,30,"CPA");
  body+=text(22,94,"0, 0")+text(378,94,d.expanded)+
    text(174,135,"S, C pair")+text(174,157,"Stored value = "+48*d.previous)+
    label(12,198,"G[n] = "+d.expanded+"  ·  y[n] = G[n] >> 7 = "+d.output,bold);
  return svg(400,212,"Separate architecture. Four shift terms enter four carry-save stages. The delay register pair holds the previous sample contribution. The final CPA resolves the numerator "+d.expanded+".",body);
}

export function sharedDiagram(d){
  let body=label(12,18,"Share the common term",bold)+label(11,51,"x[n]")+text(71,42,d.x);
  body+=wire("M49 48H108V41H151 M108 48V69H151",green)+join(108,48)+
    text(130,35,"2x")+text(129,65,"x")+box(151,31,57,51,"CPA");
  body+=wire("M208 57H226V104H67V129 M226 104H260V177",green)+join(226,104)+
    label(230,98,"T = "+d.source)+box(44,129,46,25,"<< 4")+wire("M67 154V177",green);
  body+=wire("M17 192H45 M89 192H125 M176 192H238 M282 192H315",purple)+wire("M361 192H389",green)+
    box(45,177,44,30,"CSA")+box(125,177,51,30,"z⁻¹",true)+box(238,177,44,30,"CSA")+box(315,177,46,30,"CPA");
  body+=text(25,183,"0, 0")+text(375,183,d.shared)+text(151,224,"Stored value = "+48*d.previous)+label(181,181,"S, C pair")+
    label(12,247,"G[n] = "+d.shared+"  ·  y[n] = G[n] >> 7 = "+d.output,bold);
  return svg(400,258,"Shared architecture. A CPA computes three x once. The near stage shifts left four more bits and the far stage takes T directly. A register pair remains between stages. The final CPA resolves "+d.shared+".",body);
}
function choice(text,def){const n=Number(text);return text!==null&&words.includes(n)?n:def;}
export function initial(query){return {x:choice(query.get("x"),32),previous:choice(query.get("previous"),7)};}
export function parameters(state){return state;}
export function update(state,key,value){
  if((key==="x"||key==="previous")&&words.includes(Number(value)))return {...state,[key]:Number(value)};
  return state;
}
const select=(key,label,value,prefix)=>({kind:"select",key,label,value:String(value),options:words.map(n=>({value:String(n),label:prefix+" "+n}))});
export function frame(state){
  const d=simulate(state.x,state.previous);
  const views=[{id:"expanded",label:"分開運算",graphic:expandedDiagram(d)},{id:"shared",label:"共享子式",graphic:sharedDiagram(d)}];
  const route="/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-fir-sharing",...state});
  const name="c-fir-sharing-"+state.x+"-"+state.previous;
  return {views,controls:[select("x","本拍輸入",state.x,"本拍"),select("previous","前一拍輸入",state.previous,"上拍")],
    readings:[{label:"精確分子（分開／共享）",value:d.expanded+" ／ "+d.shared},
      {label:"若遠端先截位（分開／共享）",value:d.earlyExpanded+" ／ "+d.earlyShared}],
    note:"圖上所有項先對齊到分母 128。先截位的讀值另外比較，對應遠端單一抽頭。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:name+"-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載數據與設定",name:name+".json",type:"application/json",content:()=>JSON.stringify({route,...d},null,2)+"\n"}]};
}
