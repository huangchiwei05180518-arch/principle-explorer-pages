import {label,svg,wire} from "./svg.mjs";

const inputValues=[0,6,7,13,31,255],previousValues=[0,7,10,31,255];
const center='text-anchor="middle"', bold='font-weight="700"';
const green="#087366", gray="#aabdb4";
const text=(x,y,value)=>label(x,y,value,center);
const box=(x,y,w,h,value)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#edf4ef" stroke="'+gray+'"/>'+text(x+w/2,y+h/2+5,value);
const join=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.8" fill="'+green+'"/>';
const shift=(x,n)=>Math.floor(x/2**n);
export function simulate(x,previous){
  const a=shift(x,3),b=shift(x,5),q=shift(x,2),aSum=x+q;
  const p0=5*x,p1=3*previous,total=p0+p1;
  return {x,previous,a,b,q,aSum,early:a+b,grouped:shift(aSum,3),reference:shift(p0,5),
    p0,p1,total,tap0:shift(p0,5),tap1:shift(p1,5),earlyFIR:shift(p0,5)+shift(p1,5),lateFIR:shift(total,5)};
}

export function multiplier(d){
  let body=label(12,18,"Truncate separately",bold)+label(12,124,"Group first",bold);
  body+=text(19,66,d.x)+wire("M33 62H56V47H85 M56 62V79H85",green)+join(56,62);
  body+=box(85,35,57,24,">> 3")+box(85,67,57,24,">> 5")+
    wire("M142 47H219V55H270 M142 79H219V69H270",green)+
    label(165,42,d.a)+label(165,75,d.b);
  body+=box(270,47,31,31,"+")+wire("M301 62H358",green)+label(366,67,d.early,bold);
  body+=wire("M12 104H388",gray)+text(19,177,d.x)+wire("M33 173H56V157H227 M56 173V189H85",green)+join(56,173);
  body+=box(85,177,57,24,">> 2")+wire("M142 189H203V174H227",green)+label(164,184,d.q);
  body+=box(227,148,31,34,"+")+wire("M258 165H305",green)+
    text(282,159,d.aSum)+box(305,153,49,24,">> 3")+wire("M354 165H366",green)+label(371,170,d.grouped,bold);
  body+=label(12,226,"Exact 5x / 32 = "+Number((d.p0/32).toFixed(5)));
  return svg(400,236,"Two fixed-point structures for five times x over 32. Separate truncation gives "+d.early+"; grouping gives "+d.grouped+".",body);
}
export function filter(d){
  let body=label(12,18,"Two-tap FIR · Keep 5 fractional bits",bold);
  body+=text(24,50,"x[n]")+text(24,71,d.x)+wire("M45 55H67V41H143 M67 55V103H84",green)+join(67,55);
  body+=box(84,91,42,24,"z⁻¹")+wire("M126 103H143",green)+label(87,82,d.previous);
  body+=box(143,29,53,24,"× 5")+box(143,91,53,24,"× 3")+
    wire("M196 41H250V64H268 M196 103H250V80H268",green)+label(214,35,d.p0)+label(214,98,d.p1);
  body+=box(268,56,32,32,"+")+wire("M300 72H332",green)+text(315,65,d.total)+
    box(332,60,47,24,">> 5")+wire("M356 84V106",green)+text(351,125,"y[n] = "+d.lateFIR);
  body+=wire("M12 143H388",gray)+label(12,167,"Truncate each tap: "+d.tap0+" + "+d.tap1+" = "+d.earlyFIR)+
    label(12,190,"Add first, then truncate: "+d.total+" >> 5 = "+d.lateFIR,bold);
  return svg(400,202,"A two-tap finite impulse response filter. Previous x comes from the delay register. Summing weighted numerators before truncation gives "+d.lateFIR+".",body);
}
const fallback=(value,choices,def)=>choices.includes(Number(value))&&value!==null?Number(value):def;
export function initial(p){return {x:fallback(p.get("x"),inputValues,7),previous:fallback(p.get("previous"),previousValues,10)};}
export function parameters(state){return state;}
export function update(state,key,value){
  if(key==="x"&&inputValues.includes(Number(value)))return {...state,x:Number(value)};
  if(key==="previous"&&previousValues.includes(Number(value)))return {...state,previous:Number(value)};
  return state;
}
const field=(key,label,value,options,word)=>({kind:"select",key,label,value:String(value),
  options:options.map(n=>({value:String(n),label:word+" "+n}))});
export function frame(state){
  const d=simulate(state.x,state.previous);
  const views=[{id:"multiplier",label:"常數乘法",graphic:multiplier(d)},{id:"fir",label:"兩抽頭 FIR",graphic:filter(d)}];
  const route="/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-fixed-point",...state});
  const name="c-fixed-point-"+state.x+"-"+state.previous;
  return {views,controls:[field("x","本拍輸入",state.x,inputValues,"本拍"),field("previous","上拍輸入",state.previous,previousValues,"上拍")],
    readings:[{label:"乘法先截／分組",value:d.early+" ／ "+d.grouped},{label:"FIR 先截／後截",value:d.earlyFIR+" ／ "+d.lateFIR}],
    note:"八位元無號輸入。右移代表捨去低位，實驗保留加法所需位寬。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:name+"-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載數據與設定",name:name+".json",type:"application/json",content:()=>JSON.stringify({route,...d},null,2)+"\n"}]};
}
