import {label,svg,wire} from "./svg.mjs";

const response=await fetch(new URL("./u6-source.json",import.meta.url));
if(!response.ok)throw Error("Unable to load U6 report data");
const source=await response.json();

const reports={
  lef:{label:"Liberty 與 LEF",options:{D:"D",CK:"CK",Q:"Q",QN:"QN"},default:"D",file:"dff-x1-lef.svg"},
  sta:{label:"時序約束 SDC",options:{"0.500":"500 ps","0.400":"400 ps","0.350":"350 ps","io-budgets":"500 ps · I/O 預算"},default:"0.350",file:"ripple-setup-deadlines.svg"},
  corners:{label:"PVT 與 RC 角落",options:{fast:"Fast",typical:"Typical",slow:"Slow",rc125:"Typical · RC × 1.25"},default:"slow",file:"corner-slack-comparison.svg"},
  power:{label:"切換活動與功耗",options:{"ripple-binary":"Ripple · Binary","ripple-gray":"Ripple · Gray",
    "lookahead-binary":"Lookahead · Binary","lookahead-gray":"Lookahead · Gray"},default:"ripple-binary",file:"adder-power-comparison.svg"}
};
const green="#087366", orange="#a4432d", blue="#5b4f89", rule="#a6b7af";
const middle='text-anchor="middle"';
const end='text-anchor="end"';
const bold='font-weight="700"';
const ps=v=>v.toFixed(2)+" ps";
const rounded=(v,n=2)=>Number(v.toFixed(n));
const reading=(label,value)=>({label,value});
const number=/[-+]?\d+(?:\.\d+)?(?:e[-+]?\d+)?/i;

function normalize(value,table,fallback){
  return Object.hasOwn(table,value)?value:fallback;
}
export function initial(params){
  const report=normalize(params.get("report"),reports,"lef");
  const {options,default:initialChoice}=reports[report];
  return {report,condition:normalize(params.get("condition"),options,initialChoice)};
}
export function parameters(state){
  return {report:state.report,condition:state.condition};
}
export function update(state,key,value){
  if(key==="report"&&Object.hasOwn(reports,value))return {report:value,condition:reports[value].default};
  if(key==="condition"&&Object.hasOwn(reports[state.report].options,value))return {...state,condition:value};
  return state;
}
function field(text,term){
  const value=text.match(new RegExp("("+number.source+")\\s+"+term,"i"))?.[1];
  if(value===undefined)throw Error("Missing report field: "+term);
  return Number(value);
}
function timing(text){
  const sections=text.split(/^=== .* ===\s*$/m).slice(1);
  return sections.map(section=>({
    slack:rounded(field(section,"slack \\(")*1000),
    arrival:rounded(field(section,"data arrival time")*1000),
    required:rounded(field(section,"data required time")*1000)
  }));
}
function powerRows(text){
  function row(name){
    const values=text.match(new RegExp("^"+name+"\\s+(.*)$","m"))?.[1].match(new RegExp(number.source,"ig"));
    if(values?.length<4||!values)throw Error("Missing power row: "+name);
    return values.slice(0,4).map(value=>Number(value)*1e6);
  }
  const [,switching,,total]=row("Total");
  return {switching,total,clock:row("Clock")[3]};
}

function lefFrame(pin){
  const {name,size_um:[width,height],rectangles_um:rectangles,lookup_example:lookup}=source.lef;
  const scale=112,left=47,bottom=193;
  const x=v=>left+scale*v, y=v=>bottom-scale*v;
  let content='<rect x="'+x(0)+'" y="'+y(height)+'" width="'+(scale*width)+'" height="'+(bottom-y(height))+
    '" fill="none" stroke="#37564e" stroke-width="1.5"/>';
  const palette={OBS:"#d8dcda",VDD:"#a2b7b0",VSS:"#a2b7b0",D:green,CK:blue,Q:orange,QN:orange};
  for(const key of ["OBS","VDD","VSS","D","CK","Q","QN"]){
    for(const [a,b,c,d] of rectangles[key]){
      content+='<rect data-lef-part="'+key+'" x="'+rounded(x(a))+'" y="'+rounded(y(d))+'" width="'+rounded(scale*(c-a))+
        '" height="'+rounded(scale*(d-b))+'" fill="'+palette[key]+'"'+(key===pin?' stroke="#203940" stroke-width="2"':'')+'/>';
    }
  }
  for(const key of ["D","CK","QN","Q"]){
    const [a,b,c]=rectangles[key][0], xPin=x((a+c)/2), yPin=y(b);
    const guideEnd=yPin+(key==="D"||key==="CK"?20:16);
    content+=wire("M"+xPin+" "+yPin+"V"+guideEnd,palette[key])+label(xPin,guideEnd+14,key,middle+(key===pin?" "+bold:""));
  }
  content+=label(left,21,"VDD")+label(left,217,"VSS")+label(404,21,"metal1",end)+label(404,217,width.toFixed(2)+" μm",end);
  const midpoint=lookup.cell_fall_ps.reduce((sum,v)=>sum+v,0)/lookup.cell_fall_ps.length;
  return {graphic:svg(435,231,name+" LEF metal1 pin and obstruction geometry",content),
    readings:[reading("外框",width.toFixed(2)+" × "+height.toFixed(2)+" µm"),
      reading(pin+" 的接腳矩形",String(rectangles[pin].length)),reading("Liberty 插值",midpoint.toFixed(4)+" ps")],
    note:"幾何來自 Nangate45 的 DFF_X1 LEF。Liberty 插值讀的是 Q 的下降延遲，和本圖的接腳大小無關。",
    raw:{name:"dff-x1-data.json",text:JSON.stringify(source.lef,null,2)+"\n",type:"application/json"},
  };
}
function staFrame(condition){
  const entries=Object.entries(source.sta).map(([key,report])=>[key,timing(report)]);
  const selected=entries.find(([key])=>key===condition)[1];
  if(condition==="io-budgets"){
    const original=entries.find(([key])=>key==="0.500")[1];
    const x=value=>110+value*300/500;
    let body=label(110,25,"Setup slack (ps)",bold)+label(7,25,"500 ps",bold);
    for(const [index,path] of [[2,"Input → Reg"],[3,"Reg → Output"]]){
      const y=index===2?62:112;
      body+=label(7,y+4,path)+wire("M110 "+y+"H"+x(original[index].slack),rule,'style="stroke-width:7"')+
        wire("M110 "+(y+20)+"H"+x(selected[index].slack),green,'style="stroke-width:7"')+
        label(x(original[index].slack)+6,y+4,original[index].slack.toFixed(2))+
        label(x(selected[index].slack)+6,y+24,selected[index].slack.toFixed(2));
    }
    body+=wire("M110 155h18",rule,'style="stroke-width:6"')+label(134,160,"Original")+
      wire("M244 155h18",green,'style="stroke-width:6"')+label(268,160,"Changed I/O");
    return {graphic:svg(450,174,"OpenSTA input and output setup slack with changed input and output budgets",body),
      readings:[reading("輸入 → 暫存器",ps(selected[2].slack)),reading("暫存器 → 輸出",ps(selected[3].slack)),
        reading("內部 Setup",ps(selected[0].slack))],
      note:"週期維持 500 ps。I/O 預算改動影響兩條邊界路徑，暫存器之間的 setup 餘裕仍是 143.82 ps。",
      raw:{name:"ripple-io-budgets.rpt",text:source.sta[condition]},
    };
  }
  const x=t=>100+328*t/560;
  let body=label(x(0),27,"Arrival",'fill="'+green+'"')+label(428,27,"Required",'fill="'+orange+'" '+end);
  entries.forEach(([key,data],i)=>{
    const {arrival,required}=data[0], row=57+i*34;
    if(key===condition)body+='<rect x="0" y="'+(row-15)+'" width="449" height="31" fill="#e5efeb"/>';
    body+=label(8,row+5,key==="io-budgets"?"I/O budget":reports.sta.options[key],key===condition?bold:"")+
      wire("M100 "+row+"H428",rule)+wire("M"+x(arrival)+" "+(row-12)+"v13",green,'style="stroke-width:3"')+
      wire("M"+x(required)+" "+row+"v13",orange,'style="stroke-width:3"');
  });
  body+=label(100,191,"0")+label(428,191,"560 ps",end);
  return {graphic:svg(450,200,"Arrival and required time from four OpenSTA reports",body),
    readings:[reading("到達",ps(selected[0].arrival)),reading("最晚",ps(selected[0].required)),reading("Setup 餘裕",ps(selected[0].slack)),
      reading("Hold 餘裕",ps(selected[1].slack))],
    note:"綠線是到達時刻，橘線是截止。餘裕直接讀報告。到達和截止欄已四捨五入，手減可能差 0.01 ps。",
    raw:{name:"ripple-"+condition+".rpt",text:source.sta[condition]},
  };
}
function cornersFrame(condition){
  const entries=Object.entries(source.corners).map(([key,data])=>[key,timing(data)]);
  const [,selected]=entries.find(([key])=>key===condition);
  const columns=[
    {tag:"Setup (ps)", min:-700,max:300,left:111,right:235,value:281,i:0,ticks:[-700,0,300]},
    {tag:"Hold (ps)",min:0,max:300,left:314,right:439,value:488,i:1,ticks:[0,150,300]}
  ];
  let body=label(10,25,"Condition",bold);
  entries.forEach(([key],i)=>{
    const row=58+i*35;
    if(key===condition)body+='<rect x="0" y="'+(row-15)+'" width="492" height="30" fill="#e5efeb"/>';
    body+=label(9,row+5,key==="rc125"?"RC × 1.25":reports.corners.options[key],key===condition?bold:"");
  });
  columns.forEach(({tag,min,max,left,right,value,i,ticks})=>{
    const x=v=>left+(right-left)*(v-min)/(max-min);
    body+=label(left,25,tag,bold)+wire("M"+x(0)+" 43V177",rule,'stroke-dasharray="4 4"');
    ticks.forEach(v=>body+=label(x(v),195,v,middle));
    entries.forEach(([,data],j)=>{
      const slack=data[i].slack, row=58+j*35;
      const paint=slack<0?orange:green;
      body+=wire("M"+x(0)+" "+row+"H"+x(slack),paint,'style="stroke-width:5"')+
        '<circle cx="'+x(slack)+'" cy="'+row+'" r="3.5" fill="'+paint+'"/>'+label(value,row+5,slack.toFixed(1),end);
    });
  });
  return {graphic:svg(500,205,"OpenSTA setup and hold slack across cell corners and RC sensitivity",body),
    readings:[reading("Setup",ps(selected[0].slack)),reading("Hold",ps(selected[1].slack)),
      reading("指定路徑 Setup",ps(selected[2].slack))],
    note:"Setup 與 hold 使用不同橫軸尺度。Fast、Typical、Slow 共用同一份 SPEF，RC × 1.25 只變更寄生。",
    raw:{name:condition+".rpt",text:source.corners[condition]},
  };
}
function powerFrame(condition){
  const entries=Object.entries(source.power).map(([key,report])=>[key,powerRows(report)]);
  const [,picked]=entries.find(([key])=>key===condition);
  const x=u=>143+250*u/320;
  let body=label(143,23,"Power (μW)",bold);
  entries.forEach(([key,data],i)=>{
    const row=53+i*34;
    if(key===condition)body+='<rect x="0" y="'+(row-14)+'" width="453" height="29" fill="#e5efeb"/>';
    body+=label(8,row+5,reports.power.options[key],key===condition?bold:"")+
      wire("M143 "+row+"H"+x(data.total),"#73a497",'style="stroke-width:11"')+
      wire("M143 "+row+"H"+x(data.clock),blue,'style="stroke-width:11"')+
      label(x(data.total)+7,row+5,data.total.toFixed(1));
  });
  body+=wire("M143 177H393",rule)+label(143,194,"0")+label(393,194,"320",end)+
    wire("M143 211h16",blue,'style="stroke-width:5"')+label(168,216,"Clock group");
  return {graphic:svg(455,226,"OpenROAD power across two input orders and two adders",body),
    readings:[reading("總功耗",picked.total.toFixed(2)+" µW"),reading("切換功耗",picked.switching.toFixed(2)+" µW"),
      reading("時鐘群組",picked.clock.toFixed(2)+" µW")],
    note:"深色是時鐘群組，包含在總功耗長條內。兩種輸入順序都跑同樣 512 筆，活動率來自零延遲 VCD。",
    raw:{name:condition+"-power.rpt",text:source.power[condition]},
  };
}
const build={lef:lefFrame,sta:staFrame,corners:cornersFrame,power:powerFrame};
function reportViewport(graphic){
  const width=graphic.match(/viewBox="0 0 (\d+) /)[1];
  return '<div class="u6-report-viewport" tabindex="0" role="region" aria-label="報告圖解，可左右捲動" style="--u6-figure-width:'+width+'px">'+graphic+'</div>';
}
const select=(key,label,value,choices)=>({
  kind:"select",key,label,value,options:Object.entries(choices).map(([value,label])=>({value,label}))
});
const menu=Object.fromEntries(Object.entries(reports).map(([key,spec])=>[key,spec.label]));
export function frame({report,condition}){
  const spec=reports[report];
  const {graphic,readings,note,raw}=build[report](condition);
  return {
    controls:[select("report","報告類型",report,menu),select("condition","比較條件",condition,spec.options)],
    views:[{id:"report",label:spec.label,graphic:reportViewport(graphic)}],
    readings,note,
    exports:[
      {label:"匯出比較圖",name:spec.file,content:()=>graphic},
      {label:report==="lef"?"下載座標與樣本":"下載工具報告",name:raw.name,type:raw.type??"text/plain",content:()=>raw.text},
    ]
  };
}
