import {pipelineFrame} from "./b5-pipeline.mjs";
import {arrayConnectionFigure} from "./b5-array-wires.mjs";
import {label,svg,wire} from "./svg.mjs";
import {binary,decode,multiply} from "./b5-model.mjs";

import {boothFrame,newBooth,readBooth,updateBooth} from "./b5-booth.mjs";

import {treeFrame,newTree,readTree,updateTree} from "./b5-tree.mjs";

import {fixedFrame,newFixed,readFixed,updateFixed} from "./b5-fixed.mjs";

const modes={array:"無號陣列",pipe:"陣列乘法管線",bw:"Baugh–Wooley",booth:"Booth 重編碼",tree:"乘法壓縮樹",fixed:"固定係數與查表"};
const midpoint='text-anchor="middle"';
const teal="#087366", gold="#96532e", neutral="#9ab2a8";
const select=(key,label,value,options)=>({kind:"select",key,label,value:String(value),options});
const entries=object=>Object.entries(object).map(([value,label])=>({value,label}));
const row=(label,value)=>({label,value});
const stateFor=mode=>mode==="pipe"?{mode,a:11,b:13,edge:1}:mode==="fixed"?newFixed():mode==="tree"?newTree():mode==="booth"?newBooth():mode==="bw"?{mode,a:13,b:5,stage:1}:{mode,a:11,b:13,stage:1};
function normalize(value,fallback,max){
  return /^\d+$/.test(value??"")&&Number(value)<=max?Number(value):fallback;
}

export function initial(params){
  if(params.get("mode")==="fixed")return readFixed(params);
  if(params.get("mode")==="tree")return readTree(params);
  if(params.get("mode")==="booth")return readBooth(params);
  const mode=["bw","pipe"].includes(params.get("mode"))?params.get("mode"):"array";
  const state=stateFor(mode);
  for(const key of ["a","b"])state[key]=normalize(params.get(key),state[key],15);
  if(mode==="pipe")return {...state,edge:normalize(params.get("edge"),state.edge,7)};
  const max=mode==="bw"?3:2;
  state.stage=Math.max(1,normalize(params.get("stage"),state.stage,max));
  return state;
}

export const parameters=state=>state;
export function update(state,key,value){
  if(key==="mode"&&Object.hasOwn(modes,value))return stateFor(value);
  if(state.mode==="fixed")return updateFixed(state,key,value);
  if(state.mode==="tree")return updateTree(state,key,value);
  if(state.mode==="booth")return updateBooth(state,key,value);
  if(key==="a"||key==="b")return {...state,[key]:normalize(value,state[key],15)};
  if(key==="edge"&&state.mode==="pipe")return {...state,edge:normalize(value,state.edge,7)};
  if(key==="stage")return {...state,stage:Math.max(1,normalize(value,state.stage,state.mode==="bw"?3:2))};
  return state;
}

const x=col=>366-col*39;
const tile=(col,y,value,variant)=>{
  const color=variant==="invert"?gold:variant==="active"?teal:neutral;
  const fill=variant==="invert"?"#f7e5d9":variant==="active"?"#dceee8":"#f8f7ef";
  return `<rect x="${x(col)-14}" y="${y-18}" width="28" height="24" fill="${fill}" stroke="${color}"/>`+
    label(x(col),y,value,midpoint);
};
const columns=()=>Array.from({length:8},(_,col)=>label(x(col),23,"2"+["⁰","¹","²","³","⁴","⁵","⁶","⁷"][col],midpoint)).join("");
const digits=(word,y,style)=>Array.from({length:8},(_,col)=>tile(col,y,(word>>col)&1,style)).join("");

function partials(data){
  let body=columns();
  data.cells.forEach((cells,j)=>{
    const y=52+j*30;
    body+=label(9,y,"PP"+j);
    for(const cell of cells)body+=tile(cell.column,y,cell.value,cell.inverted?"invert":cell.value?"active":"");
  });
  if(data.signed){
    body+=label(9,172,"+1")+tile(4,172,1,"invert")+tile(7,172,1,"invert");
  }
  body+=wire("M10 187H388",teal)+label(9,220,"P")+digits(data.sum,220,"active");
  return svg(400,238,"Shifted partial products and eight-bit result",body);
}

function compression(data,index){
  const stage=data.stages[index-1];
  let body=columns();
  stage.inputs.forEach((word,i)=>{const y=51+30*i;body+=label(9,y,"In "+(i+1))+digits(word,y,"");});
  body+=wire("M10 131H388",teal)+label(9,164,"S")+digits(stage.sum,164,"active")+
    label(9,195,"2K")+digits(stage.carry&255,195,"active")+
    label(9,221,"Stage "+index+" / "+data.stages.length)+label(389,221,"Carry goes left one column",'text-anchor="end"');
  return svg(400,237,"One carry-save stage: three input rows, sum and shifted carry",body);
}

export function frame(state){
  const modeControl=select("mode","乘法模式",state.mode,entries(modes));
  if(state.mode==="pipe")return pipelineFrame(state,modeControl,(prefix)=>Array.from({length:16},(_,v)=>({value:String(v),label:prefix+" = "+v})));
  if(state.mode==="fixed")return fixedFrame(state,modeControl);
  if(state.mode==="tree")return treeFrame(state,modeControl);
  if(state.mode==="booth")return boothFrame(state,modeControl);
  const data=multiply(state.a,state.b,state.mode==="bw");
  const numberOptions=Array.from({length:16},(_,v)=>({
    value:String(v),label:binary(v,4)+" · "+(data.signed?decode(v):v)
  }));
  const views=[
    {id:"partials",label:"部分積",graphic:partials(data)},
    {id:"compress",label:"壓縮過程",graphic:compression(data,state.stage)}
  ];
  let connected;
  if(state.mode==="array"){
    connected=arrayConnectionFigure(state.a,state.b);
    views.push({id:"array-wires",label:"全加器接線",graphic:connected.graphic});
  }
  return {
    controls:[
      modeControl,
      select("a","輸入 A",state.a,numberOptions.map(v=>({...v,label:"A "+v.label}))),
      select("b","輸入 B",state.b,numberOptions.map(v=>({...v,label:"B "+v.label}))),
      select("stage","壓縮級",state.stage,data.stages.map((_,i)=>({value:String(i+1),label:"第 "+String(i+1)+" 級"}))),
    ],
    views,
    readings:[row("十進位乘積",String(data.product)),row("八位元乘積",binary(data.sum))],
    note:data.signed
      ?"橘框只反相恰好含一個符號位的項，另加第 4 與第 7 欄的一。每級把三列壓成兩列。"
      :"每個位元 AND 產生一項。對齊權重後，同欄送進全加器；S 留在本欄，進位往左一欄。",
    exports:[
      ...views.map(view=>({label:"匯出"+view.label+"圖",name:"b5-"+state.mode+"-"+view.id+".svg",content:()=>view.graphic})),
      {label:"下載本例資料",name:"b5-example.json",type:"application/json",content:()=>JSON.stringify({state,values:data},null,2)+"\n"},
      ...(connected?[{label:"下載循線資料",name:"b5-array-wires.json",type:"application/json",content:()=>JSON.stringify({state,values:connected.data},null,2)+"\n"}]:[]),
    ],
  };
}
