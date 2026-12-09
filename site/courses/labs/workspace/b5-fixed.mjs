import {label,svg,wire} from "./svg.mjs";
import {canonicalDigits,lookupMultiplier8,logMultiplier8} from "./b5-fixed-model.mjs";

const colors={teal:"#087366",orange:"#96532e",line:"#b8cbc1",soft:"#dceee8"};
const middle='text-anchor="middle"';
const methods={csd:"固定係數",lookup:"模組查表",log:"對數近似"};
const coefficients={book:87,positive:12,negative:-4};
const operands={book:[189,211],small:[25,39],zero:[0,255],limit:[255,255]};
const controls=(key,label,value,options)=>({kind:"select",key,label,value:String(value),options:Object.entries(options).map(([value,label])=>({value,label}))});
export const newFixed=()=>({mode:"fixed",method:"csd",example:"book",precision:4});
const labels=state=>state.method==="csd"
  ?Object.fromEntries(Object.entries(coefficients).map(([key,value])=>[key,value+" × 13"]))
  :Object.fromEntries(Object.entries(operands).map(([key,[a,b]])=>[key,a+" × "+b]));

export function updateFixed(state,key,value){
  if(key==="method"&&Object.hasOwn(methods,value)){
    const next={...state,method:value};
    if(!Object.hasOwn(labels(next),next.example))next.example="book";
    return next;
  }
  if(key==="example"&&Object.hasOwn(labels(state),value))return {...state,example:value};
  if(key==="precision"&&/^[2-7]$/.test(value??""))return {...state,precision:Number(value)};
  return state;
}
export function readFixed(params){
  const state=["method","example","precision"].reduce((state,key)=>updateFixed(state,key,params.get(key)),newFixed());
  return state;
}
const stat=(label,value)=>({label,value:String(value)});
const heading=(x,y,text)=>label(x,y,text,'font-weight="700"');
const rule=y=>wire("M13 "+y+"H394",colors.line);
const signed=v=>v<0?"−"+Math.abs(v):String(v);
const explicit=v=>v>0?"+"+v:signed(v);
const binary=v=>v.toString(2);

function csdFigure(value){
  const digits=canonicalDigits(value);
  const x=index=>364-index*43;
  let body=heading(12,22,"Signed digits for "+signed(value));
  digits.forEach((digit,i)=>{
    const xpos=x(i);
    body+=label(xpos,51,"2"+["⁰","¹","²","³","⁴","⁵","⁶","⁷"][i],middle);
    body+=`<rect x="${xpos-15}" y="60" width="30" height="33" fill="${digit?colors.soft:"#f9f6ee"}" stroke="${digit?colors.teal:colors.line}"/>`;
    body+=label(xpos,82,explicit(digit),middle);
  });
  const terms=digits.flatMap((digit,i)=>digit?[digit*2**i]:[]);
  body+=rule(108)+heading(12,130,"Weighted sum")+label(12,152,terms.length?terms.map(explicit).join(" ")+" = "+signed(value):"0");
  const product=value*13;
  body+=heading(12,184,"Scale each term by 13")+label(12,207,terms.length?terms.map(term=>explicit(term*13)).join(" ")+" = "+signed(product):"0");
  return {graphic:svg(405,226,"Signed powers of two and the resulting shift and add terms",body),data:{coefficient:value,digits,terms,product},
    readings:[stat("非零位數",terms.length),stat("乘積",product)],note:"帶符號位可為 −1、0 或 1。兩個非零位之間至少隔一個 0。"};
}

function lookupFigure(a,b){
  const data=lookupMultiplier8(a,b);
  let body=heading(12,22,"Split each operand into two 4-bit blocks");
  body+=label(13,44,"A = "+a+" · B = "+b);
  const nodes=[50,146,242,338];
  const block=(x,y,w,h,text)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colors.soft}" stroke="${colors.teal}"/>`+label(x+w/2,y+h/2+5,text,middle);
  data.parts.forEach(({i,j,address,stored},k)=>{
    const x=nodes[k];
    const hex="0x"+address.toString(16).toUpperCase().padStart(2,"0");
    body+=label(x,67,"A"+i+" | B"+j,middle)+wire(`M${x} 72v11`,colors.teal)+block(x-39,84,78,36,"ROM "+hex);
    body+=label(x+5,140,stored);
  });
  body+=wire("M50 120v73h40 M146 120v57 M242 120v57 M338 120v73h-35",colors.teal);
  body+=wire("M50 154H26V301h66",colors.orange)+`<circle cx="50" cy="154" r="3" fill="${colors.teal}"/>`;
  body+=label(56,168,"High 4")+label(152,168,"×1")+label(248,168,"×1")+label(344,168,"×16");
  body+=block(90,177,213,29,"Upper slices → 3:2 reduction");
  body+=wire("M173 206v34 M220 206v34",colors.teal)+label(153,229,"S")+label(226,230,"2C");
  body+=block(104,240,184,29,"12-bit CPA");
  body+=label(31,278,"Low 4");
  const low=data.product&15, high=data.product>>4;
  body+=block(92,286,121,30,"P[3:0] = "+low);
  body+=wire("M196 269v8h113v9",colors.teal)+block(242,286,134,30,"P[15:4] = "+high);
  body+=rule(328)+heading(12,353,"Product = "+data.product);
  return {graphic:svg(405,371,"Four ROM reads feed the upper carry-save adder and lower bypass",body),data,
    readings:[stat("精確乘積",data.product),stat("單張小表", "256 bytes")],note:"最低四位從低低項直通。各表讀出的其餘位元按欄權重送進壓縮和加法。"};
}

const cache=new Map();
function measureLog(fraction){
  if(cache.has(fraction))return cache.get(fraction);
  const model=logMultiplier8(fraction);
  let worst=0;
  for(let a=0;a<256;a++)for(let b=0;b<256;b++){
    const result=model.multiply(a,b);
    worst=Math.max(worst,Math.abs(result.estimated-result.exactRounded));
  }
  const allocated=2*256*model.logBits+2**model.inverseAddressBits*8;
  const record={model,worst,allocated};
  cache.set(fraction,record);
  return record;
}
function logFigure(a,b,fraction){
  const {model,worst,allocated}=measureLog(fraction);
  const result=model.multiply(a,b);
  const zero=result.sum===null;
  let body=heading(12,24,"A = "+a+" · B = "+b+" · Fraction bits = "+fraction);
  if(zero){
    body+=label(12,54,"Zero detected: bypass both log tables");
  }else{
    const block=(x,y,w,h,text)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${colors.soft}" stroke="${colors.teal}"/>`+label(x+w/2,y+h/2+5,text,middle);
    body+=label(12,63,"A")+label(12,133,"B")+wire("M27 58H45 M27 128H45",colors.teal);
    body+=block(45,43,91,30,"Log ROM")+block(45,113,91,30,"Log ROM");
    body+=wire("M136 58h48v22 M136 128h48v-22 M197 93h32 M322 93h61",colors.teal);
    body+=label(142,48,"L(A) "+result.codeA)+label(142,151,"L(B) "+result.codeB);
    body+=`<circle cx="184" cy="93" r="13" fill="#f9f6ee" stroke="${colors.teal}"/>`+label(184,98,"+",middle);
    body+=block(229,78,93,30,"Inverse ROM")+label(201,82,result.sum)+label(328,82,"Round / clip")+label(390,98,"P");
  }
  body+=rule(170)+heading(12,194,"Exact 8-bit output")+label(381,194,result.exactRounded,'text-anchor="end"')+
    heading(12,221,"Log table output")+label(381,221,result.estimated,'text-anchor="end"')+
    rule(237)+label(12,262,"Worst error over 65,536 pairs: "+worst+" LSB")+
    label(12,285,"Allocated ROM capacity: "+allocated+" bits");
  return {graphic:svg(405,299,"Two log ROM outputs feed an adder and then an inverse ROM with output rounding",body),
    data:{a,b,fraction,...result,worst,allocated,logBits:model.logBits,inverseWords:model.inverseWords,inverseAddressBits:model.inverseAddressBits},
    readings:[stat("精確取整",result.exactRounded),stat("查表輸出",result.estimated),stat("最大誤差",worst+" LSB")],
    note:"誤差和精確乘積做同樣的 8 位元取整後再比較。ROM 數量假設兩張對數表，反查表按地址位寬配置。"};
}

export function fixedFrame(state,modeControl){
  const input=Object.hasOwn(labels(state),state.example)?state.example:"book";
  const [a,b]=operands[input]??operands.book;
  const detail=state.method==="csd"?csdFigure(coefficients[input]):state.method==="lookup"?lookupFigure(a,b):logFigure(a,b,state.precision);
  const options=[modeControl,controls("method","實驗",state.method,methods),controls("example","輸入算例",input,labels(state))];
  if(state.method==="log")options.push(controls("precision","對數小數位",state.precision,
    Object.fromEntries([2,3,4,5,6,7].map(n=>[n,n+" 位小數"]))));
  return {
    controls:options,
    views:[{id:"b5-fixed",label:methods[state.method],graphic:detail.graphic}],
    readings:detail.readings,
    note:detail.note,
    exports:[
      {label:"匯出目前圖解",name:"b5-"+state.method+".svg",content:()=>detail.graphic},
      {label:"下載本例資料",name:"b5-fixed-example.json",type:"application/json",content:()=>JSON.stringify({state,values:detail.data},null,2)+"\n"},
    ]
  };
}
