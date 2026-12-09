import {label,svg,wire} from "./svg.mjs";

const cases={
  burst:{name:"連續 4 拍旁路",select:[1,1,0,0,0,0,1,1],a:[1,3,5,9,6,10,12,15],b:[2,7,6,12,9,5,3,8]},
  alternating:{name:"每拍交替，輸入固定",select:[1,0,1,0,1,0,1,0],a:Array(8).fill(15),b:Array(8).fill(15)},
};
const bypass=[0,1,18,26,28,39,6,7];
const green="#087366", gray="#aabdb4", purple="#71538b";
const center='text-anchor="middle"', bold='font-weight="700"';
const rect=(x,y,w,h,fill="#edf4ef",stroke=gray)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'"/>';
const caption=(x,y,value)=>label(x,y,value,center);
const wireText=(x,y,value)=>label(x,y,value,'font-size="13"');
const caseOf=key=>Object.hasOwn(cases,key)?key:"burst";
const popcount=value=>value.toString(2).replaceAll("0","").length;

export function multiply(a,b,d,select){
  const aIso=select?a:0,bIso=select?b:0;
  const product=a*b,productIso=aIso*bIso;
  return {a,b,d,select,aIso,bIso,product,productIso,y:select?product:d,yIso:select?productIso:d};
}

export function simulate(key){
  const stimulus=cases[key];
  const samples=stimulus.select.map((select,i)=>multiply(stimulus.a[i],stimulus.b[i],bypass[i],select));
  const toggles=(...names)=>samples.slice(1).reduce((total,sample,i)=>
    total+names.reduce((count,name)=>count+popcount(sample[name]^samples[i][name]),0),0);
  return {samples,counts:{baseIn:toggles("a","b"),isoIn:toggles("aIso","bIso"),
    baseProduct:toggles("product"),isoProduct:toggles("productIso"),baseOut:toggles("y"),isoOut:toggles("yIso")}};
}

export function circuit(){
  let body="";
  for(const [i,y] of [52,164].entries()){
    const isolated=i===1;
    body+=label(10,y-34,isolated?"Operand isolation":"Baseline",bold);
    body+=label(10,y-2,"A")+label(10,y+20,"B")+
      wire("M24 "+(y-7)+"H"+(isolated?60:199)+" M24 "+(y+15)+"H"+(isolated?60:199));
    if(isolated){
      body+=rect(60,y-17,44,20)+rect(60,y+5,44,20)+caption(82,y-2,"AND")+caption(82,y+20,"AND")+
        wire("M104 "+(y-7)+"H199 M104 "+(y+15)+"H199")+
        label(131,y-11,"A′")+label(131,y+11,"B′");
      body+=wire("M82 "+(y+25)+"V"+(y+64)+"H329V"+(y+28)+" M82 "+(y-17)+"V"+(y-24)+"H5V"+(y+64)+"H82",purple)+
        '<circle cx="82" cy="'+(y+64)+'" r="2.4" fill="'+purple+'"/>';
    }else body+=wire("M329 "+(y+28)+"V"+(y+63),purple);
    body+=rect(199,y-17,44,42)+caption(221,y+9,"×")+
      wire("M243 "+(y+4)+"H276V"+(y-7)+"H311 M264 "+(y+14)+"H311 M347 "+(y+4)+"H371",green)+
      rect(311,y-17,36,45)+caption(329,y+10,"MUX")+
      wireText(273,y-10,"M")+wireText(252,y+19,"D")+label(375,y+9,"Y",bold)+
      wireText(309,y+81,"SEL")+wireText(299,y-10,"1")+wireText(299,y+10,"0");
  }
  return svg(400,251,"Baseline and operand isolation. When SEL is zero, both multiplexers send D to Y. The isolated multiplier also receives zeros instead of A and B.",body);
}

function activity(data){
  const x=i=>99+i*37;
  let body=label(9,18,"Sample",bold);
  for(const [i,s] of data.samples.entries()){
    const gx=x(i);
    if(!s.select)body+=rect(gx-16,25,32,126,"#e8f2e9","none");
    body+=caption(gx,18,i+1)+caption(gx,44,s.select);
    for(const [key,y] of [["product",75],["productIso",107],["y",139]])
      body+=caption(gx,y,s[key].toString(16).toUpperCase().padStart(2,"0"));
  }
  for(const [name,y] of [["SEL",44],["Base M",75],["Isol. M",107],["Y (both)",139]])body+=label(9,y,name,bold);
  body+=label(9,171,"Shaded: bypass · Values in hex");
  return svg(400,179,"Eight samples. When bypassed, the isolated multiplier settles at zero. Both designs have the same Y at every sample.",body);
}

export function initial(params){return {pattern:caseOf(params.get("pattern"))};}
export function parameters(state){return state;}
export function update(state,key,value){
  return key==="pattern"&&Object.hasOwn(cases,value)?{pattern:value}:state;
}

export function frame(state){
  const data=simulate(state.pattern);
  const {counts}=data;
  const views=[{id:"activity",label:"逐拍比較",graphic:activity(data)},{id:"circuit",label:"接線",graphic:circuit()}];
  const route="/principle-explorer-pages/courses/labs/workspace/?"+new URLSearchParams({course:"digital-ic",lab:"c-operand",...state});
  const stem="c-operand-"+state.pattern;
  return {views,controls:[{kind:"select",key:"pattern",label:"工作負載",value:state.pattern,
    options:Object.entries(cases).map(([value,c])=>({value,label:c.name}))}],
    readings:[{label:"乘法器輸入切換",value:counts.baseIn+" → "+counts.isoIn+" 位"},
      {label:"乘積切換",value:counts.baseProduct+" → "+counts.isoProduct+" 位"},
      {label:"Y 切換（兩版）",value:counts.baseOut+" 位"}],
    note:"比較 8 筆穩態樣本間的位元切換。箭頭由基準指向隔離版。",
    exports:[...views.map(v=>({label:"匯出"+v.label,name:stem+"-"+v.id+".svg",content:()=>v.graphic})),
      {label:"下載刺激與結果",name:stem+".json",type:"application/json",content:()=>JSON.stringify({route,...data},null,2)+"\n"}]};
}
