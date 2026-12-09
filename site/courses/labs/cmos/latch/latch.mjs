import {runDeck} from "../spice-session.mjs";
import {fileLink,waveCsv,waveSvg} from "../a6/evidence.mjs";

const root=document.querySelector("#latch-workspace");
const field=name=>root.querySelector("#latch-"+name);
const select=field("case");
const chart=root.querySelector("svg");
const settings={
  hold:{stem:"latch-hold", start:250,end:3250,
    signals:[["d","D"],["m","EN"],["q","Q"]],
    guide:"D 先改為 1。EN 關閉後，D 降回 0，觀察 Q 能否維持為高。"},
  gap:{stem:"latch-pair-gap",start:1550,end:3050,
    signals:[["d","D"],["m","EN M"],["s","EN S"],["qm","Q M"],["q","Q"]],
    guide:"先關閉前級，再開後級。D 的上升緣在空檔內。"},
  overlap:{stem:"latch-pair-overlap",start:1550,end:3050,
    signals:[["d","D"],["m","EN M"],["s","EN S"],["qm","Q M"],["q","Q"]],
    guide:"先開後級，再關閉前級。D 的上升緣在兩級同時開啟時到達。"},
};
const evidence=["deck","csv","wave","schematic"].map(field);
const pending=fetch(new URL("decks.json",import.meta.url)).then(r=>{
  if(!r.ok)throw Error("Unable to load latch decks");
  return r.json();
});
pending.catch(()=>{});
let sequence=0,queue=Promise.resolve();
const sampleTime=2800;

function sample(time, values, at) {
  const i=time.findIndex(value=>value>=at);
  if(i<1)throw Error("Missing sample");
  return values[i-1]+(values[i]-values[i-1])*(at-time[i-1])/(time[i]-time[i-1]);
}
function draw(time,values,spec){
  const x=t=>58+(t-spec.start)*337/(spec.end-spec.start);
  const range=spec.end-spec.start;
  const tick=range>2000?[500,1000,1500,2000,2500,3000]:[1600,2000,2400,2800];
  const plotLeft=58, plotRight=395;
  const label=(a,b,value,attrs="")=>'<text x="'+a+'" y="'+b+'" '+attrs+'>'+value+'</text>';
  let body='<path d="M'+x(sampleTime)+' 13V158" stroke="#667887" stroke-dasharray="4 3"/>';
  for(const t of tick)body+=label(x(t),177,t,'text-anchor="middle"');
  body+=label(399,177,"ps");
  spec.signals.forEach(([signal,name],row)=>{
    const bottom=43+row*(spec.signals.length===3?46:26);
    const color=["#275c53","#5b4f88","#3e607e","#8f582f","#a13c1f"][row];
    const y=v=>bottom-17*v/1.8;
    const trace=values(signal);
    const pointList=[];
    time.forEach((t,i)=>{
      if(t>=spec.start&&t<=spec.end)pointList.push(x(t).toFixed(2)+","+y(trace[i]).toFixed(2));
    });
    body+=label(4,bottom-5,name)+'<path d="M'+plotLeft+' '+bottom+'H'+plotRight+'" stroke="#bdcbc6"/>'+
      '<path d="M'+pointList.join("L")+'" fill="none" stroke="'+color+'" stroke-width="2.6"/>'+
      '<circle cx="'+x(sampleTime)+'" cy="'+y(sample(time,trace,sampleTime))+'" r="3.3" fill="'+color+'"/>';
  });
  chart.innerHTML=body;
  chart.setAttribute("aria-label",spec.signals.map(([,name])=>name).join("、")+"波形，虛線為 2800 ps 的取樣時刻");
}
function refresh(){
  const version=++sequence, kind=select.value, spec=settings[kind];
  field("guide").textContent=spec.guide;
  field("status").textContent="正在計算波形…";
  chart.setAttribute("aria-busy","true");
  for(const link of evidence)link.hidden=true;
  root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:null}));
  queue=queue.then(async()=>{
    if(version!==sequence||root.hidden)return;
    const deck=(await pending)[kind];
    const wave=await runDeck(deck);
    if(version!==sequence||root.hidden)return;
    const columns=Object.fromEntries(wave.variableNames.map((key,i)=>[key,wave.data[i].values]));
    const time=columns.time.map(t=>t*1e12);
    const values=id=>columns["v("+id+")"];
    const measured=(label,key)=>label+" "+Math.max(0,sample(time,values(key),sampleTime)).toFixed(3)+" V";
    draw(time,values,spec);
    chart.removeAttribute("aria-busy");
    const readings=kind==="hold"?[measured("D","d"),measured("Q","q")]:[measured("Q M","qm"),measured("Q","q")];
    field("status").textContent="2.80 ns · "+readings.join(" ／ ");
    fileLink(field("deck"),spec.stem+".cir",deck);
    fileLink(field("csv"),spec.stem+".csv",waveCsv(time,spec.signals.map(([id])=>[id,values(id)])),"text/csv");
    fileLink(field("wave"),spec.stem+".svg",waveSvg(chart),"image/svg+xml");
    const path=kind==="hold"?"./static-tg-latch.svg":"../a6/dff-schematic.svg";
    field("schematic").href=new URL(path,import.meta.url);
    field("schematic").download=kind==="hold"?"static-tg-latch.svg":"dff-schematic.svg";
    field("schematic").hidden=false;
    root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:deck}));
  }).catch(()=>{
    if(version===sequence&&!root.hidden){
      chart.removeAttribute("aria-busy");
      field("status").textContent="模擬未完成，請再切換一次。";
    }
  });
}
select.addEventListener("change",()=>{
  const state=new URL(location.href);
  state.searchParams.set("condition",select.value);
  history.replaceState(history.state,"",state);
  refresh();
});
export function update(){
  const key=new URL(location.href).searchParams.get("condition");
  select.value=Object.hasOwn(settings,key)?key:"hold";
  select.disabled=false;
  refresh();
}
