import {label,svg,wire} from "./svg.mjs";
import {compress,multiply} from "./b5-model.mjs";

const inks=["#087366","#624784","#9b4d2d"];
const headings=["Input","CSA 1","CSA 2","CPA out"];
const mid='text-anchor="middle"';
const stream=(a,b)=>[{id:"T1",a,b},{id:"T2",a:7,b:6},null,{id:"T3",a:0,b:9}];
function firstBank({id,a,b}) {
 const {rows,stages}=multiply(a,b,false);
 const first=stages[0];
 return {id,sum:first.sum,carry:first.carry,pp3:rows[3]};
}

function secondBank({id,sum,carry,pp3}) {
 const output=compress([sum,carry,pp3]);
 return {id,sum:output.sum,carry:output.carry};
}

export function pipeline(a,b) {
 const inputs=stream(a,b);
 let registers=[null,null,null,null];
 const frames=[{edge:0,registers}];
 for(let edge=1;edge<=7;edge++){
  const [input,first,second]=registers;
  registers=[inputs[edge-1]??null,
   input&&firstBank(input),
   first&&secondBank(first),
   second&&{id:second.id,product:second.sum+second.carry}];
  frames.push({edge,registers});
 }
 return frames;
}

export function pipelineFigure(frame) {
 let body=label(12,19,"Pipeline registers after edge "+frame.edge,'font-weight="700"');
 const boxes=frame.registers.map((state,i)=>{
  const x=14+95*i, color=state?inks[Number(state.id.at(-1))-1]:"#859994";
  const text=(y,v)=>label(x+42,y,v,mid);
  let result='<rect x="'+x+'" y="60" width="84" height="110" fill="#eef3ed" stroke="'+color+'"/>'+text(48,headings[i]);
  if(!state) return result+text(117,"Empty");
  result+=label(x+42,82,state.id,mid+' font-weight="700" fill="'+color+'"');
  const values=i===0?[state.a+" × "+state.b]:i===3?["P = "+state.product]:
   ["S = "+state.sum,"2K = "+state.carry,...(i===1?["PP3 = "+state.pp3]:[])];
  return result+values.map((v,j)=>text(109+23*j,v)).join("");
 });
 body+=boxes.join("")+wire("M98 116h11m-4 -3l4 3l-4 3 M193 116h11m-4 -3l4 3l-4 3 M288 116h11m-4 -3l4 3l-4 3","#415b54");
 body+=label(14,199,"One token advances one register per edge.")+
  label(14,221,"PP3 follows the same token into CSA 2.");
 return svg(399,232,"Four register banks after rising edge "+frame.edge+". Empty banks have no valid result.",body);
}
export function pipelineWiring(frame) {
 const state=frame.registers[1];
 const signal=["#087366","#624784","#9b4d2d"];
 const note=state?"Edge "+frame.edge+" · "+state.id:"Edge "+frame.edge+" · Empty";
 const center=(x,y,v)=>label(x,y,v,mid);
 const block=(x,y,width,height)=>'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="#eef3ed" stroke="#415b54"/>';
 const gates=[63,86,109];
 let body=label(13,19,"Aligned inputs to CSA 2",'font-weight="700"')+label(294,19,note);
 body+=block(58,55,71,65)+center(93,92,"CSA 1");
 for(const [i,y] of gates.entries()){
  body+=label(12,y+4,"PP"+i)+wire("M44 "+y+"H58","#415b54");
 }
 body+=block(184,41,95,147)+center(232,56,"Registers")+
  block(329,64,60,104)+center(359,120,"CSA 2");
 const names=["S","2K","PP3"], at=[76,116,156], keys=["sum","carry","pp3"];
 for(const [i,y] of at.entries()){
  const path=i===2?"M44 156H184":"M129 "+(76+23*i)+"H148V"+y+"H184";
  body+=wire(path,signal[i])+wire("M279 "+y+"H329",signal[i])+center(232,y+4,names[i]+(state?" = "+state[keys[i]]:""));
 }
 body+=label(12,160,"PP3")+label(60,150,"Bypass")+
  label(14,214,"All three registers capture the same transaction.");
 return svg(403,225,"PP3 bypasses CSA 1. S, shifted carry and PP3 are captured together and feed CSA 2.",body);
}

const brief=state=>state?state.id+" · "+state.product:"—";
export function pipelineFrame(state,modeControl,numberOptions) {
 const frames=pipeline(state.a,state.b),frame=frames[state.edge];
 const graphic=pipelineFigure(frame),wiring=pipelineWiring(frame);
 const controls=[modeControl,
   {kind:"select",key:"a",label:"T1 輸入 A",value:String(state.a),options:numberOptions("A")},
   {kind:"select",key:"b",label:"T1 輸入 B",value:String(state.b),options:numberOptions("B")},
   {kind:"buttons",key:"edge",label:"時鐘",options:[
    {value:String(Math.max(0,state.edge-1)),label:"上一拍",disabled:state.edge===0},
    {value:String(Math.min(7,state.edge+1)),label:"下一拍",disabled:state.edge===7}]}];
 return {controls,views:[{id:"pipeline",label:"管線逐拍",graphic},{id:"pipeline-wiring",label:"PP3 旁通接線",graphic:wiring}],
  readings:[{label:"時鐘邊緣",value:String(frame.edge)},{label:"有效輸出",value:brief(frame.registers[3])}],
  note:"T2 固定為 7×6，第 3 拍空一筆，T3 為 0×9。空槽和乘積 0 可以分開辨認。",
  exports:[{label:"匯出本拍圖",name:"b5-pipeline.svg",content:()=>graphic},
   {label:"匯出旁通接線",name:"b5-pipeline-wiring.svg",content:()=>wiring},
   {label:"下載逐拍資料",name:"b5-pipeline.json",type:"application/json",content:()=>JSON.stringify({state,frames},null,2)+"\n"}]};
}
