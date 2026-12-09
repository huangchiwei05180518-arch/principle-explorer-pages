import {label,svg,wire} from "./svg.mjs";

const cases={
  samples:{title:"連續輸入樣本",values:[0,7,10,4,0,0]},
  impulse:{title:"單脈衝 · 32 後歸零",values:[32,0,0,0,0]},
};
const center='text-anchor="middle"', bold='font-weight="700"';
const green="#087366", purple="#71538b", gray="#aabdb4";
const text=(x,y,value)=>label(x,y,value,center);
const box=(x,y,w,h,value,reg=false)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+(reg?"#eee7f3":"#edf4ef")+'" stroke="'+gray+'"/>'+text(x+w/2,y+h/2+5,value);
const join=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.6" fill="'+green+'"/>';

export function simulate(values){
  let d1=0,d2=0,s1=0,s2=0;
  return values.map(x=>{
    const p0=5*x,p1=3*d1,p2=2*d2;
    const direct=p0+p1+p2, transposed=p0+s1, next1=3*x+s2,next2=2*x;
    const row={x,d1,d2,s1,s2,p0,p1,p2,direct,transposed,next1,next2,
      directY:Math.floor(direct/32),transposedY:Math.floor(transposed/32)};
    [d1,d2]=[x,d1];
    [s1,s2]=[next1,next2];
    return row;
  });
}

export function directDiagram(d){
  let body=label(12,18,"Direct form · Delay input samples",bold);
  body+=label(13,46,"x[n]")+wire("M46 41H107 M154 41H226 M273 41H306",green)+
    box(107,29,47,24,"z⁻¹",true)+box(226,29,47,24,"z⁻¹",true);
  for(const [x,k,v] of [[65,5,d.x],[184,3,d.d1],[290,2,d.d2]]){
    body+=wire("M"+x+" 41V71",green)+join(x,41)+label(x+7,63,v)+box(x-22,71,44,24,"× "+k);
  }
  body+=wire("M65 95V135H168 M184 95V120 M290 95V157",green)+
    label(72,124,d.p0)+label(191,111,d.p1)+label(297,118,d.p2);
  body+=box(168,120,32,30,"+")+wire("M200 135H231V172H274",green)+label(214,164,d.p0+d.p1);
  body+=box(274,157,32,30,"+")+wire("M306 172H369",green)+text(335,163,d.direct);
  body+=label(12,216,"Numerator G[n] = "+d.direct+"   ·   y[n] = G[n] >> 5 = "+d.directY,bold);
  return svg(400,229,"Direct FIR. Two registers delay the input samples, then the three weighted products are summed. Numerator "+d.direct+".",body);
}

export function transposedDiagram(d){
  let body=label(12,18,"Transposed form · Delay partial sums",bold)+label(13,46,"x[n]")+label(72,34,d.x);
  body+=wire("M46 41H329 M70 41V69 M204 41V69 M329 41V69",green)+join(70,41)+join(204,41)+join(329,41);
  body+=box(48,69,44,24,"× 2")+box(182,69,44,24,"× 3")+box(307,69,44,24,"× 5");
  body+=wire("M70 93V142H105 M204 93V127 M329 93V127",green)+
    label(77,115,d.next2)+label(211,115,3*d.x)+label(336,115,d.p0);
  body+=box(105,130,46,24,"z⁻¹",true)+wire("M151 142H188",purple)+text(169,134,d.s2)+
    box(188,127,32,30,"+")+wire("M220 142H243",green)+text(231,133,d.next1)+
    box(243,130,46,24,"z⁻¹",true)+wire("M289 142H313",purple)+text(301,134,d.s1)+
    box(313,127,32,30,"+")+wire("M345 142H390",green)+text(368,134,d.transposed);
  body+=text(129,171,"S₂")+text(266,171,"S₁")+
    label(12,216,"Numerator G[n] = "+d.transposed+"   ·   y[n] = G[n] >> 5 = "+d.transposedY,bold);
  return svg(400,229,"Transposed FIR. The current sample is broadcast to all three taps. The registers hold earlier partial sums. Numerator "+d.transposed+".",body);
}

const valid=(pattern,beat)=>Number.isInteger(beat)&&beat>=1&&beat<=cases[pattern].values.length;
export function initial(query){
  const pattern=Object.hasOwn(cases,query.get("pattern"))?query.get("pattern"):"samples";
  const beat=Number(query.get("beat"));
  return {pattern,beat:valid(pattern,beat)?beat:3};
}
export function parameters(state){return state;}
export function update(state,key,value){
  if(key==="pattern"&&Object.hasOwn(cases,value))return {pattern:value,beat:1};
  if(key==="beat"&&valid(state.pattern,Number(value)))return {...state,beat:Number(value)};
  return state;
}
const select=(key,label,value,options)=>({kind:"select",key,label,value:String(value),options});
export function frame(state){
  const rows=simulate(cases[state.pattern].values), d=rows[state.beat-1];
  const views=[{id:"direct",label:"直接式",graphic:directDiagram(d)},{id:"transposed",label:"轉置式",graphic:transposedDiagram(d)}];
  const route="/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-transposed-fir",...state});
  const stem="c-transposed-fir-"+state.pattern+"-"+state.beat;
  return {views,controls:[
    select("pattern","輸入序列",state.pattern,Object.entries(cases).map(([value,item])=>({value,label:item.title}))),
    select("beat","觀察拍數",state.beat,rows.map((_,i)=>({value:String(i+1),label:"第 "+(i+1)+" 拍"})))],
    readings:[{label:"本拍輸入",value:String(d.x)},{label:"直接／轉置分子",value:d.direct+" ／ "+d.transposed},{label:"兩式輸出",value:String(d.directY)}],
    note:"暫存器起始為 0，圖上用的是本拍寫入前的舊值。兩式都在輸出右移 5 位。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:stem+"-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載資料與設定",name:stem+".json",type:"application/json",content:()=>JSON.stringify({route,...state,rows},null,2)+"\n"}]};
}
