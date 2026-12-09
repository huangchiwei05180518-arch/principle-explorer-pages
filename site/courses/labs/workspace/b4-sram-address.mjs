import {label,svg,wire} from "./svg.mjs";

const cells=[[0,1,0,1],[1,0,1,0],[1,1,0,0],[0,0,1,1]];
const gray="#aabdb4",green="#087366",purple="#71538b",ink="#314f47";
const center='text-anchor="middle"',bold='font-weight="700"';
const text=(x,y,value)=>label(x,y,value,center);
const bin=(n,width)=>n.toString(2).padStart(width,"0");
const box=(x,y,w,h,fill="#edf4ef",stroke=gray)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const dot=(x,y,color)=>'<circle cx="'+x+'" cy="'+y+'" r="2.2" fill="'+color+'"/>';
const route=state=>"/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"b4-sram-address",...state});
export function decode(address,read){
  const row=address>>2,col=address&3;
  return {address,read,row,col,wordLines:cells.map((_,i)=>Number(read&&i===row)),columnSelects:cells.map((_,i)=>Number(read&&i===col)),data:read?cells[row][col]:null};
}

export function arrayDiagram(d){
  let body=label(12,17,"4 rows × 4 columns · One bit per address",bold);
  const ys=[61,98,135,172],xs=[125,194,263,332];
  body+=box(9,44,70,140)+text(44,73,"Row")+text(44,92,"decoder")+
    label(11,38,"A[3:2]")+wire("M43 39V44",ink);
  for(const [c,x] of xs.entries()){
    const color=d.read&&c===d.col?purple:gray;
    body+=wire("M"+(x-23)+" 36V213 M"+(x+23)+" 36V213",color)+text(x,200,"BL"+c+" pair");
  }
  for(const [r,y] of ys.entries()){
    const active=d.read&&r===d.row;
    const rowColor=active?green:gray;
    body+=wire("M79 "+(y-16)+"H373",rowColor)+label(374,y-12,"WL"+r,active?bold:"");
    for(const [c,x] of xs.entries()){
      const selected=active&&c===d.col;
      const colColor=d.read&&c===d.col?purple:gray;
      body+=wire("M"+(x-23)+" "+(y-6)+"H"+(x-13)+" M"+(x+13)+" "+(y+6)+"H"+(x+23),colColor)+
        dot(x-23,y-6,colColor)+dot(x+23,y+6,colColor)+wire("M"+x+" "+(y-16)+"V"+(y-11),rowColor)+dot(x,y-16,rowColor)+box(x-13,y-11,26,22,selected?"#d5eadf":active?"#e9f3ed":"#fcfaf5",selected?green:gray)+
        text(x,y+5,cells[r][c]);
    }
  }
  body+=box(92,213,278,28)+text(230,232,d.read?"Column MUX · COL"+d.col:"Column MUX · Open")+
    label(12,229,"A[1:0]")+wire("M60 225H92",ink);
  body+=wire("M224 241V256 M234 241V256",d.read?purple:gray)+box(179,256,100,28)+
    text(229,275,"Sense amp")+wire("M279 270H348",d.read?green:gray)+label(354,274,d.read?"D = "+d.data:"D = —",bold);
  return svg(410,293,d.read?"Address selects WL"+d.row+" and BL"+d.col+" differential pair. Data is "+d.data+".":"Read disabled. All word lines and column selections are zero.",body);
}

export function decoderDiagram(d){
  const msb=(d.row>>1)&1,lsb=d.row&1;
  let body=label(11,18,"Selected word line · NAND plus inverter",bold);
  body+=text(43,47,"A3 = "+msb)+text(43,78,"A2 = "+lsb)+
    wire("M72 42H164 M72 73H164",green)+(msb?"":box(87,32,31,19)+text(102,46,"INV"))+(lsb?"":box(87,63,31,19)+text(102,77,"INV"))+
    label(126,37,msb?"A3":"¬A3")+label(126,68,lsb?"A2":"¬A2")+
    box(164,30,57,55)+text(192,63,"NAND")+
    wire("M221 57H245",green)+box(245,43,38,28)+text(264,62,"INV")+
    wire("M283 57H306",green)+box(306,43,43,28)+text(327,62,"AND")+
    wire("M328 103V71 M349 57H369",d.read?green:gray)+text(328,120,"READ = "+Number(d.read))+label(373,61,"WL"+d.row,bold)+label(373,80,d.wordLines[d.row],bold);
  body+=wire("M12 134H395",gray)+label(12,155,"One-hot outputs",bold);
  for(const [i,x] of [70,160,250,340].entries()){
    body+=box(x-30,171,60,43,d.wordLines[i]?"#d7eae1":"#faf7ef")+text(x,187,"WL"+i)+text(x,204,d.wordLines[i]);
  }
  return svg(410,224,"For the selected row, NAND and inverter evaluate its unique address term. READ gates the word line. Only one output may be high.",body);
}
export function initial(q){
  const text=q.get("address"),address=Number(text);
  return {address:text!==null&&Number.isInteger(address)&&address>=0&&address<16?address:9,read:q.get("read")!=="0"};
}
export function parameters(s){return {address:s.address,read:Number(s.read)};}
export function update(s,key,value){
  const n=Number(value);
  if(key==="address"&&Number.isInteger(n)&&n>=0&&n<16)return {...s,address:n};
  if(key==="read"&&(value==="0"||value==="1"))return {...s,read:value==="1"};
  return s;
}
export function frame(state){
  const d=decode(state.address,state.read);
  const views=[{id:"array",label:"列與欄",graphic:arrayDiagram(d)},{id:"decoder",label:"字線解碼",graphic:decoderDiagram(d)}];
  const name="b4-sram-address-"+state.address+"-"+Number(state.read);
  return {views,controls:[
    {kind:"select",key:"address",label:"四位元位址",value:String(state.address),options:Array.from({length:16},(_,i)=>({value:String(i),label:"位址 "+bin(i,4)}))},
    {kind:"select",key:"read",label:"讀取使能",value:String(Number(state.read)),options:[{value:"1",label:"讀取啟用"},{value:"0",label:"讀取停用"}]}],
    readings:[{label:"字線",value:d.read?"WL"+d.row:"皆為 0"},{label:"欄選",value:d.read?"COL"+d.col:"皆斷開"},{label:"讀值",value:d.read?String(d.data):"無"}],
    note:"高兩位選列，低兩位選欄。這個模型追選擇與資料方向，電壓波形請看同篇感測 Lab。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:name+"-"+v.id+".svg",content:()=>v.graphic+"\n"})),
      {label:"下載資料與設定",name:name+".json",type:"application/json",content:()=>JSON.stringify({route:route(parameters(state)),cells,...d},null,2)+"\n"}]};
}
