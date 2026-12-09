import {fileLink,waveCsv,waveSvg} from "../a6/evidence.mjs";
import {caseDelays,simulateSense} from "./model.mjs";

const by=id=>document.getElementById("b9-"+id);
const root=by("workspace");
const plot=root.querySelector("svg");
const bit=by("bit"),condition=by("case");
const channels=["pc","wl","sa","bl","blb","s","sb","q","qb"];
const cache=new Map();
let version=0;

function draw(result){
  const left=46,right=398,start=820,end=1240;
  const x=t=>left+(right-left)*(t-start)/(end-start);
  const title=(x,y,word,anchor="start")=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${word}</text>`;
  const path=(name,y,color,dash="none")=>`<path d="${result.time.flatMap((t,i)=>t>=start&&t<=end?
    [`${x(t).toFixed(2)},${y(result.voltage(name)[i]).toFixed(2)}`]:[]).join(" ").replace(/^/,"M")}" fill="none" stroke="${color}" stroke-width="2.3" stroke-dasharray="${dash}"/>`;
  let markup=title(47,21,"Bit lines (V)")+title(47,102,"Sense outputs (V)")+title(47,190,"WL · SAE");
  for(const [top,bottom,names] of [[24,79,["bl","blb"]],[111,167,["s","sb"]]]){
    const y=v=>bottom-v*(bottom-top)/1.8;
    for(const v of [0,.9,1.8])
      markup+=`<path d="M${left} ${y(v)}H${right}" stroke="#d4ddda"/>`+title(left-5,y(v)+4,v.toFixed(1),"end");
    markup+=path(names[0],y,"#087869")+path(names[1],y,"#a8462b","6 3");
  }
  markup+=title(8,206,"WL")+title(8,232,"SAE");
  markup+=path("wl",v=>210-v*7,"#55659b")+path("sa",v=>228-v*7,"#8f5d2e","5 3");
  markup+=`<path d="M${x(result.sample)} 19V229" stroke="#68737d" stroke-width="1" stroke-dasharray="3 3"/>`;
  for(const t of [850,1000,1100,1200])markup+=title(x(t),248,t,"middle");
  markup+=title(401,248,"ps","end")+title(12,268,"Solid: BL / S")+title(167,268,"Dashed: BLB / SB");
  plot.innerHTML=markup;
}

async function render(){
  const requested=++version;
  const which=Number(bit.value),mode=condition.value;
  const key=which+":"+mode;
  for(const name of ["deck","schematic","wave","csv"])by(name).hidden=true;
  by("status").textContent="正在重跑 ngspice…";
  plot.setAttribute("aria-busy","true");
  try{
    if(!cache.has(key))cache.set(key,simulateSense(which,mode).catch(error=>{cache.delete(key);throw error;}));
    const result=await cache.get(key);
    if(requested!==version||root.hidden)return;
    root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:result.deck}));
    draw(result);
    const delta=Math.round(result.delta*1000);
    const sampled=Math.round(result.captured*1000);
    const volts=[result.finalS,result.finalSB].map(v=>Math.max(0,v).toFixed(2)).join("／");
    by("status").textContent=`位線差 ${delta} mV · 閂鎖輸入差 ${sampled} mV · S／SB ${volts} V`;
    by("guide").textContent=result.rail?
      "隔離管關閉後，交叉回授把差值放大到兩個穩定電位。":
      "SAE 維持低，隔離管仍導通，閂鎖輸出沒有分到兩端。";
    const diagram=document.querySelector("#experiment-diagram svg");
    if(diagram)fileLink(by("schematic"),"sram-sense.svg",diagram.outerHTML,"image/svg+xml");
    fileLink(by("deck"),"sram-sense.cir",result.deck);
    fileLink(by("wave"),"sram-sense-wave.svg",waveSvg(plot),"image/svg+xml");
    fileLink(by("csv"),"sram-sense.csv",waveCsv(result.time,channels.map(name=>[name,result.voltage(name)])),"text/csv");
  }catch{
    if(requested===version&&!root.hidden)by("status").textContent="模擬未完成，請重新選擇條件。";
  }finally{
    if(requested===version)plot.removeAttribute("aria-busy");
  }
}
for(const input of [bit,condition])input.addEventListener("change",()=>{
  const url=new URL(location.href);
  url.searchParams.set("senseBit",bit.value);
  url.searchParams.set("senseCase",condition.value);
  history.replaceState(history.state,"",url);
  render();
});
export function update(){
  const params=new URLSearchParams(location.search);
  bit.value=params.get("senseBit")==="1"?"1":"0";
  const mode=params.get("senseCase");
  condition.value=Object.hasOwn(caseDelays,mode)?mode:"normal";
  bit.disabled=condition.disabled=false;
  render();
}
