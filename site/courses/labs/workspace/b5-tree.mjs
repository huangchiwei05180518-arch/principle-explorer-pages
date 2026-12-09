import {label,svg,wire} from "./svg.mjs";
import {counter42,daddaMac,daddaMultiply,wallaceMultiply} from "./b5-tree-model.mjs";

const presets={
  book:{a:25,b:39,p:300},
  dense:{a:255,b:255,p:65535},
  sparse:{a:128,b:3,p:255},
};
const designs={wallace:"Wallace",dadda:"Dadda",mac:"Dadda 乘加",counter:"4:2 壓縮器"};
const mid='text-anchor="middle"';
const teal="#087366", gold="#96532e", neutral="#9ab2a8";
const choose=(key,label,value,options)=>({kind:"select",key,label,value:String(value),options});
const pairs=object=>Object.entries(object).map(([value,label])=>({value,label}));
const frameOf=(state,graphic,viewLabel,data,controls,readings,note)=>({
  controls,views:[{id:"b5-tree",label:viewLabel,graphic}],readings,note,
  exports:[
    {label:"匯出目前圖解",name:"b5-"+state.design+".svg",content:()=>graphic},
    {label:"下載本例資料",name:"b5-tree-example.json",type:"application/json",content:()=>JSON.stringify({state,values:data},null,2)+"\n"},
  ]
});
const shape=(x,y,w,h,fill,stroke)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}"/>`;
const numbered=(length,format=(v)=>String(v))=>Array.from({length},(_,i)=>({value:String(i),label:format(i)}));
const setupDesign=design=>({mode:"tree",design,preset:"book",stage:1,pattern:23});
export const newTree=()=>setupDesign("wallace");
function calculate(state){
  const {a,b,p}=presets[state.preset];
  if(state.design==="mac")return daddaMac(a,b,8,p);
  return state.design==="wallace"?wallaceMultiply(a,b,8):daddaMultiply(a,b,8);
}
const positive=value=>/^\d+$/.test(String(value));
export function updateTree(state,key,value){
  if(key==="design"&&Object.hasOwn(designs,value))return {...state,design:value,stage:1};
  if(key==="preset"&&Object.hasOwn(presets,value))return {...state,preset:value};
  if(key==="pattern"&&positive(value)&&Number(value)<32)return {...state,pattern:Number(value)};
  if(key==="stage"&&state.design!=="counter"&&positive(value)&&Number(value)>0&&Number(value)<=calculate(state).stages.length)
    return {...state,stage:Number(value)};
  return state;
}
export const readTree=params=>["design","preset","stage","pattern"].reduce((state,key)=>updateTree(state,key,params.get(key)),newTree());

const colX=column=>385-22*column;
function dotGrid(columns,bottom,accumulatorRow){
  return columns.map((values,column)=>values.map((value,i)=>{
    const mark=accumulatorRow&&column<16&&i===values.length-1;
    const ink=mark?gold:teal;
    return `<circle cx="${colX(column)}" cy="${bottom-i*8}" r="3.1" stroke="${ink}" fill="${value?ink:"#fffdf7"}"/>`;
  }).join("")).join("");
}

const count=n=>n.reduce((total,counter)=>total+(counter.inputs.length===3),0);
function drawTree(state,trace){
  const levels=trace.stages;
  const current=levels[state.stage-1];
  const input=state.stage===1?trace.initial:levels[state.stage-2].columns;
  const part=(text,y)=>label(9,y,text,'font-weight="700"');
  const totals=levels.flatMap(level=>level.counters);
  const fa=count(current.counters),ha=current.counters.length-fa;
  const before=rowWeight(input),after=rowWeight(current.columns);
  const goal=current.target===undefined?"group 3 rows":"height ≤ "+current.target;
  let body=part("Input to stage "+state.stage,19)+dotGrid(input,99,state.design==="mac"&&state.stage===1)+
    wire("M9 108H396","#bdcdc6")+part("Output: "+goal,132)+dotGrid(current.columns,211,false)+
    wire("M9 220H396","#bdcdc6");
  body+=trace.initial.map((_,column)=>label(colX(column),238,column,mid)).join("");
  body+=part("FA "+fa+" · HA "+ha,261)+label(396,261,"Weight "+before+" → "+after,'text-anchor="end"');
  return {graphic:svg(405,275,"Partial product columns before and after the selected carry-save stage",body),
    totalFA:count(totals),totalHA:totals.length-count(totals)};
}
function rowWeight(columns){
  return columns.reduce((total,column,i)=>total+column.reduce((sum,v)=>sum+v,0)*2**i,0);
}

function bitInputs(pattern){
  const all=Array.from({length:5},(_,i)=>pattern>>(4-i)&1);
  return {inputs:all.slice(0,4),transferIn:all[4]};
}
function drawCounter({inputs,transferIn,...values}){
  const yTop=59,yBottom=140;
  const strong='font-weight="700"';
  let body=shape(101,yTop,84,39,"#dceee8",teal)+label(143,83,"FA 1",mid+' '+strong)+
    shape(101,yBottom,84,39,"#dceee8",teal)+label(143,164,"FA 2",mid+' '+strong);
  body+=[[72,116],[143,143],[214,170]].map(([start,end],i)=>
    wire(`M${start} 36v10H${end}v13`,teal)+label(start,28,"x"+(i+1)+" = "+inputs[i],mid)).join("");
  body+=wire("M132 98v42 M150 98v12h110",teal)+label(145,123,"s="+values.upperSum)+label(270,114,"t out="+values.transferOut);
  body+=wire("M66 119h45v21 M205 131h-32v9",teal)+label(15,124,"x4="+inputs[3])+label(209,135,"t in="+transferIn);
  body+=wire("M119 179v19h-36 M164 179v19h36",teal)+label(16,203,"S="+values.sum)+label(208,203,"Carry="+values.carry);
  body+=label(16,232,"x1+x2+x3+x4+t in = S+2(Carry+t out)");
  return svg(405,245,"Two full adders connected as a 4:2 carry-save compressor",body);
}
export function treeFrame(state,modeControl){
  const controls=[modeControl,choose("design","壓縮方法",state.design,pairs(designs))];
  if(state.design==="counter"){
    const sampled=bitInputs(state.pattern);
    const data={...sampled,...counter42(sampled.inputs,sampled.transferIn)};
    controls.push(choose("pattern","輸入 x1…x4、t in",state.pattern,numbered(32,i=>"輸入 "+i.toString(2).padStart(5,"0"))));
    return frameOf(state,drawCounter(data),"4:2 電路",data,controls,
      [{label:"本欄 S",value:data.sum},{label:"下一欄 Carry",value:data.carry},{label:"橫向 t out",value:data.transferOut}],
      "先看 FA 1 的 t out。單獨改最後一位 t in 時，只有 FA 2 的輸出可能改變。");
  }
  const trace=calculate(state);
  const {graphic,totalFA,totalHA}=drawTree(state,trace);
  controls.push(choose("preset","輸入算例",state.preset,pairs({book:"25 × 39",dense:"255 × 255",sparse:"128 × 3"})),
    choose("stage","壓縮級",state.stage,trace.stages.map((_,i)=>({value:String(i+1),label:"第 "+String(i+1)+" 級"}))));
  const {a,b,p}=presets[state.preset];
  const expression=state.design==="mac"?a+" × "+b+" + "+p:a+" × "+b;
  return frameOf(state,graphic,"部分積欄",trace,controls,
    [{label:expression,value:trace.product},{label:"全加器／半加器",value:totalFA+" ／ "+totalHA}],
    state.design==="mac"?"橘點是第一級額外送入的累加值 P。實心點為 1，空心點是同一條線目前為 0。"
      :"實心點為 1，空心點是同一條線目前為 0。換一級，觀察同欄的點和進位如何重新排列。");
}
