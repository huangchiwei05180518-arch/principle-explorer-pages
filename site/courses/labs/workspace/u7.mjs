import {label,svg,wire} from "./svg.mjs";
import {columnSchematic,sixRows,treeSchematic} from "./u7-csa.mjs";
import {addSubSchematic} from "./u7-addsub.mjs";
import {addSub,bit,bits,carryCases,compress,fastCarry,hex} from "./u7-model.mjs";

import {families,prefixFigure,prefixNetwork} from "./u7-prefix.mjs";

const red="#a4432d", teal="#087366", light="#e3efea", purple="#584e84";
const mid='text-anchor="middle"';
const bold='font-weight="700"';
const title=(x,y,text)=>label(x,y,text,bold);
const menu={addsub:"二補數加減",carry:"加速進位",prefixTree:"前綴樹比較",csa:"進位儲存"};
const defaults={addsub:{a:3,b:5,op:"sub"},carry:{case:"select"},prefixTree:{case:"select",family:"bk",trace:7},csa:{a:13,b:7,c:11}};
const numbers=Object.fromEntries(Array.from({length:16},(_,v)=>[v,String(v)]));
const operators={add:"A + B",sub:"A − B"};
const operandOptions=prefix=>Object.fromEntries(Object.keys(numbers).map(v=>[v,prefix+" = "+v]));
const operands=["A","B","C"].map(operandOptions);
const presets=Object.fromEntries(Object.entries(carryCases).map(([key,v])=>[key,v.label]));
const measures=await fetch(new URL("./u7-carry-reports.json",import.meta.url)).then(r=>{
  if(!r.ok)throw Error("Unable to load U7 carry timing reports");
  return r.json();
});
const timingPaths=Object.fromEntries(Object.entries(measures.reports).map(([key,report])=>{
  const hit=report.match(/([\d.]+)\s+data arrival time/);
  const row=measures.metrics.measurements[key];
  if(!hit||Math.abs(Number(hit[1])*1000-row.delay_ps)>.0001)throw Error("STA report mismatch: "+key);
  return [key,{...row,delay_ps:Number(hit[1])*1000}];
}));
const toolOptions={ripple8:"Ripple",skip8:"Carry-skip",select8:"Carry-select",prefix8:"Prefix"};
const outputs=Object.fromEntries(Array.from({length:8},(_,i)=>[i+1,"C"+(i+1)]));
const byKey={family:families,trace:outputs,a:numbers,b:numbers,c:numbers,op:operators,case:presets,tool:toolOptions};
const valid=(value,options,fallback)=>Object.hasOwn(options,value)?value:fallback;
const numeric=(key,value)=>["a","b","c","trace"].includes(key)?Number(value):value;
const reading=(label,value)=>({label,value});
const box=(x,y,w,h,fill,stroke="#9ab2a8")=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const button=(key,label,value,values)=>({kind:"select",key,label,value:String(value),options:Object.entries(values).map(([v,label])=>({value:v,label}))});
const figure=(id,label,graphic)=>({id,label,graphic});
function safeMobile(graphic){
  const w=graphic.match(/viewBox="0 0 (\d+) /)[1];
  return '<div class="u7-example-viewport" tabindex="0" role="region" aria-label="算例圖解，可左右捲動" style="--u7-figure-width:'+w+'px">'+graphic+'</div>';
}
export function initial(params){
  const mode=valid(params.get("mode"),menu,"addsub");
  const state={mode,...defaults[mode]};
  if(mode==="carry")state.tool="select8";
  for(const key of Object.keys(state)){
    if(key!=="mode")state[key]=numeric(key,valid(params.get(key),byKey[key],state[key]));
  }
  return state;
}
export function parameters(state){
  return state;
}
export function update(state,key,value){
  if(key==="mode"&&Object.hasOwn(menu,value)){
    const next={mode:value,...defaults[value]};
    if(value==="carry")next.tool="select8";
    return next;
  }
  if(Object.hasOwn(state,key)&&Object.hasOwn(byKey[key]??{},value))return {...state,[key]:numeric(key,value)};
  return state;
}

function addSubFrame(state){
  const data=addSub(state.a,state.b,state.op==="sub");
  const {carry,sum,borrow,overflow}=data;
  return {views:[figure("addsub","加減器",addSubSchematic(data))],
    controls:[button("op","運算",state.op,operators),button("a","輸入 A",state.a,operands[0]),button("b","輸入 B",state.b,operands[1])],
    readings:[reading("低四位",bits(sum,4)),reading("C₄ ／ 借位",carry[4]+" ／ "+borrow),reading("有號溢位",String(overflow))],
    note:"先看 XOR 後的 B′ 與 C₀。減法時 C₄ 為 0 表示無號借位；有號溢位由 C₃、C₄ 是否相同決定。",
    data};
}
function csaFrame(state){
  const data=compress(state.a,state.b,state.c);
  const tree=sixRows(state.a,state.b,state.c);
  return {views:[figure("csa","逐欄接線",columnSchematic(data)),figure("csaTree","六列壓縮樹",treeSchematic(tree))],
    controls:["a","b","c"].map((key,i)=>button(key,"輸入 "+key.toUpperCase(),state[key],operands[i])),
    readings:[reading("S",bits(data.sumRow,4)),reading("K",bits(data.carryRow,4)),reading("三列總和",bits(data.sum,6)+" = "+data.sum),reading("六列總和",String(tree.fourth.sum))],
    note:"六列樹另加 5、9、3，線上數值用十進位。",
    data:{...data,tree}};
}
function carryFrame(state){
  const data=fastCarry(carryCases[state.case]);
  const active=data.low.p===1;
  let compare=title(15,24,"Carry-skip")+label(15,50,"Low P = "+data.low.p+", C₀ = "+data.cin);
  compare+=box(15,63,147,35,active?light:"#f9f6ee")+label(88,86,"Bypass",mid)+
    box(181,63,147,35,active?"#f9f6ee":light)+label(254,86,"Carry chain",mid)+
    label(418,86,"C₄ = "+data.c4,mid);
  const branchOrigin=active?88:254;
  compare+=wire("M"+branchOrigin+" 98v9H418V94m-4 5 4-5 4 5",teal);
  compare+=title(15,120,"Carry-select")+label(15,143,"High 4 bits");
  [data.high0,data.high1].forEach((v,i)=>{
    const x=99+146*i;
    compare+=box(x,153,132,33,data.c4===i?light:"#f9f6ee")+label(x+66,174,"if C₄ = "+i+": "+v,mid);
  });
  const candidateOrigin=165+146*data.c4;
  compare+=wire("M"+candidateOrigin+" 186v8H418v-13m-4 5 4-5 4 5",teal)+label(418,174,hex(data.sum),mid)+label(15,211,"A = "+hex(data.a)+"     B = "+hex(data.b));
  let prefix=title(12,22,"Prefix intervals for bit 7");
  [1,2,3].forEach((stage,j)=>{
    const {lo,hi,p,g}=data.levels[stage][7];
    const y=42+j*44;
    prefix+=label(12,y+22,"Layer "+stage)+box(101,y,68+20*(hi-lo),31,light)+
      label(111,y+21,"["+hi+":"+lo+"]")+label(380,y+21,"G = "+g+" / P = "+p,mid);
  });
  prefix+=label(12,202,"C₈ = "+data.c8,bold)+label(418,202,"Sum = "+hex(data.sum),mid);
  const path=timingPaths[state.tool], width=450;
  let timing=title(9,22,"Pre-layout delay (ps)");
  for(const [i,[key,value]] of Object.entries(timingPaths).entries()){
    const y=43+i*33;
    timing+=label(9,y+15,toolOptions[key])+box(123,y,240*value.delay_ps/400,21,key===state.tool?light:"#c1d2ce")+
      label(width-9,y+15,value.delay_ps.toFixed(2),'text-anchor="end"');
  }
  timing+=label(10,192,"Area: "+path.area_um2.toFixed(3)+" μm²");
  return {views:[figure("branches","跳躍／選擇",svg(460,223,"Carry skip path and carry select candidates",compare)),
      figure("prefix","並行前綴",svg(460,216,"Prefix intervals, propagation and generation",prefix)),
      figure("timing","佈局前報告",svg(width,207,"Measured pre-layout carry delays",timing))],
    controls:[button("case","輸入算例",state.case,presets),button("tool","時序報告",state.tool,toolOptions)],
    readings:[reading("C₄ ／ C₈",data.c4+" ／ "+data.c8),reading("八位元和",hex(data.sum)),reading("映射延遲",path.delay_ps.toFixed(2)+" ps")],
    note:"淺綠是本次選中的路徑或候選。延遲由佈局前的 OpenSTA 報告讀出。",
    data, raw:{[state.tool+"-sta.rpt"]:measures.reports[state.tool]}};
}

function prefixFrame(state){
  const input=carryCases[state.case];
  const data=prefixNetwork(state.family,input,state.trace);
  return {views:[figure("prefixTree","前綴樹",prefixFigure(data))],
    controls:[button("family","前綴樹",state.family,families),button("trace","追蹤進位",state.trace,outputs),
      button("case","輸入算例",state.case,presets)],
    readings:[reading("合併點／最長合併深度",data.merges+" ／ "+data.depth),
      reading("逐排最大扇出／跨欄跨度和",data.fanout+" ／ "+data.wires),
      reading("C"+state.trace+" ／ 低八位和",data.carries[state.trace]+" ／ "+hex(data.sum))],
    note:"深色線標出所選進位依賴的結構，可沿線追到輸入。扇出包含直通，跨度按跨過的欄距累加。",
    data:{...data,inputs:{a:input.a,b:input.b,cin:input.cin}}};
}
const build={addsub:addSubFrame,carry:carryFrame,prefixTree:prefixFrame,csa:csaFrame};
const filenames={addsub:"shared-addsub.svg",csa:"csa-columns.svg",csaTree:"csa-tree.svg",branches:"carry-skip-select.svg",prefix:"carry-prefix-span.svg",prefixTree:"carry-prefix-tree.svg",timing:"carry-delays.svg"};
export function frame(state){
  const detail=build[state.mode](state);
  const choose=id=>detail.views.find(view=>view.id===id)??detail.views[0];
  return {
    controls:[button("mode","算例類型",state.mode,menu),...detail.controls],
    views:detail.views.map(view=>({...view,graphic:["addsub","prefixTree","csa","csaTree"].includes(view.id)?view.graphic:safeMobile(view.graphic)})),
    readings:detail.readings,note:detail.note,
    exports:[
      {label:"匯出圖解",name:id=>filenames[choose(id).id],content:id=>choose(id).graphic},
      {label:"下載本例資料",name:"u7-example.json",type:"application/json",content:()=>JSON.stringify({state,values:detail.data},null,2)+"\n"},
      ...Object.entries(detail.raw??{}).map(([name,value])=>({label:"下載原時序報告",name,type:"text/plain",content:()=>value}))
    ]
  };
}
