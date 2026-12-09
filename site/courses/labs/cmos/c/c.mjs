import {runDeck} from "../spice-session.mjs";
import {resetCases,resetDeck,resetCircuit,resetReadout,resetWaveform} from "./dff-control.mjs";
import {deadlineFigure,levelFigure} from "./comparison.mjs";
import {powerCases,powerDeck,powerMetrics,powerSchematic,powerWaveform,predict} from "./power-gate.mjs";

const root = document.querySelector("#c-workspace");
const el = key => document.getElementById("c-"+key);
const select = el("case");
const plot = root.querySelector("svg");
const colors = ["#476494","#087869","#9d472d","#64518b"];
const circuits = {
  "dff-control": {
    title: "DFF 重設與致能",
    variants: resetCases,
    note: "沿用兩級傳輸閘鎖存器。重設時用理想控制斷開資料與回授，再用 NMOS 清零。波形使用 1.8 V Level 1 MOS；未量測 recovery／removal。",
    traces: [],
  },
  "power-gate": {
    title: "電源閘控與喚醒",
    variants: powerCases,
    note: "斷電 6 ns 後，量核心供電差恢復到 1.62 V 所需時間。等效開關與 RC 用於比較虛擬電源軌。",
    traces: [],
  },
  dvfs: {
    title: "降壓與工作期限",
    variants: [["high","1.8 V ／ 280 ps"],["middle","1.4 V ／ 340 ps"],
      ["low","1.2 V ／ 430 ps"],["low-fast","1.2 V ／ 280 ps"]],
    note: "八次切換須在 3 ns 內完成。每次輸出要先到達 10% 或 90%，才算完成一筆。",
    end: 4, traces: [["v(a)","輸入 A"],["v(y)","輸出 Y"]],
  },
  "level-shifter": {
    title: "位準轉換器",
    variants: [["level-nominal","1.0 V 輸入"],["level-weak","0.55 V 輸入"]],
    note: "直連的 D 反相。比較 X 是否拉低到足以打開右側上拉，以及 Y 能否升到高壓域。",
    end: 5, traces: [["v(a)","輸入 A"],["v(y)","輸出 Y"],["v(d)","直連 D"],["v(x)","節點 X"]],
  },
};
const decks = fetch(new URL("decks.json",import.meta.url)).then(response=>{
  if (!response.ok) throw Error("Unable to load SPICE decks");
  return response.json();
});
decks.catch(()=>{});
let request=0, queue=Promise.resolve();
const downloads=new Map();

function crossings(time, values, threshold, rises) {
  const hits=[];
  for(let i=1;i<time.length;i++){
    const before=values[i-1], after=values[i];
    if(rises ? before<threshold && after>=threshold : before>threshold && after<=threshold){
      hits.push(time[i-1]+(time[i]-time[i-1])*(threshold-before)/(after-before));
    }
  }
  return hits;
}

function sample(time, values, at) {
  const i=time.findIndex(t=>t>=at);
  if(i<1) throw Error("Missing samples");
  return values[i-1]+(values[i]-values[i-1])*(at-time[i-1])/(time[i]-time[i-1]);
}
function deadlineEvents(time, signals) {
  const input=signals["v(a)"], output=signals["v(y)"];
  const vdd=Math.max(...input);
  const starts=crossings(time,input,vdd/2,true).concat(crossings(time,input,vdd/2,false)).sort((a,b)=>a-b);
  const falls=crossings(time,output,.1*vdd,false), rises=crossings(time,output,.9*vdd,true);
  return starts.map((launch,i)=>({launch,settled:(i%2?rises:falls).find(t=>t>=launch&&t<(starts[i+1]??4))}));
}

function deadlineMetrics(time, signals) {
  const events=deadlineEvents(time,signals);
  const accepted=events.filter(({settled})=>settled<=3).length;
  const current=signals["i(vdd)"], vdd=Math.max(...signals["v(a)"]);
  let energy=-vdd*time[0]*current[0]*1e6;
  for(let i=1;i<time.length&&time[i-1]<3;i++){
    const start=time[i-1], stop=Math.min(3,time[i]);
    const last=current[i-1]+(current[i]-current[i-1])*(stop-start)/(time[i]-start);
    energy-=vdd*(current[i-1]+last)*.5*(stop-start)*1e6;
  }
  return [["準時完成",accepted+"／"+events.length],
    ["0–3 ns 供電能量",energy.toFixed(2)+" fJ"]];
}

function levelMetrics(time, signals) {
  const rise=crossings(time,signals["v(y)"],1.62,true).find(t=>t>=.96&&t<2.96);
  const volts=key=>sample(time,signals["v("+key+")"],2.5).toFixed(3)+" V";
  const current=(-sample(time,signals["i(vd)"],2.5)*1e6).toFixed(2)+" µA";
  return [["Y 上跨 1.62 V",rise===undefined?"未跨越":rise.toFixed(3)+" ns"],
    ["2.5 ns 的 X ／ Y",volts("x")+" ／ "+volts("y")],
    ["直連電流（2.5 ns）",current]];
}
function setMetrics(items) {
  el("readings").replaceChildren(...items.map(([label,value])=>{
    const group=document.createElement("div"), dt=document.createElement("dt"), dd=document.createElement("dd");
    dt.textContent=label;
    dd.textContent=value;
    group.append(dt,dd);
    return group;
  }));
}

function draw(time, signals, mode) {
  plot.setAttribute("viewBox","0 0 420 180");
  const {end,traces}=circuits[mode];
  const x=t=>37+t/end*350;
  const y=v=>147-v/1.8*116;
  const text=(a,b,label)=>'<text x="'+a+'" y="'+b+'" text-anchor="middle">'+label+'</text>';
  const path=(points,color,dash="")=>'<path d="'+points+'" fill="none" stroke="'+color+'" '+dash+'/>';
  let body=text(17,18,"V")+text(403,165,"ns");
  for(const v of [0,.9,1.8]){
    body+=path("M37 "+y(v)+"H388","#adbbb6")+text(18,y(v)+4,v.toFixed(1));
  }
  for(let tick=0;tick<=end;tick++) body+=text(x(tick),165,tick);
  const mark=mode==="dvfs"?3:2.5;
  body+=path("M"+x(mark)+" 22V147","#747783",'stroke-dasharray="4 3"');
  for(const [index,[key]] of traces.entries()){
    const values=signals[key];
    const points=time.filter((_,i)=>i%4===0).map((t,i)=>x(t).toFixed(2)+","+y(values[i*4]).toFixed(2));
    body+=path("M"+points.join("L"),colors[index],index>1?'stroke-width="2.4" stroke-dasharray="6 3"':'stroke-width="2.4"');
  }
  plot.innerHTML=body;
  plot.setAttribute("aria-label",traces.map(([,name])=>name).join("、")+"的電壓波形");
}
function download(key, name, contents, type) {
  const link=el(key);
  if(downloads.has(key)) URL.revokeObjectURL(downloads.get(key));
  const url=URL.createObjectURL(new Blob([contents],{type}));
  downloads.set(key,url);
  link.href=url;
  link.download=name;
  link.hidden=false;
}
function exportCircuit(id) {
  const live=document.querySelector("#experiment-diagram svg");
  if(!live)return;
  const copy=live.cloneNode(true);
  const properties=["fill","stroke","stroke-width","stroke-linejoin","font-family","font-size"];
  const source=live.querySelectorAll("text,path,circle");
  copy.querySelectorAll("text,path,circle").forEach((shape,i)=>{
    const style=getComputedStyle(source[i]);
    for(const property of properties)shape.style.setProperty(property,style.getPropertyValue(property));
  });
  download("schematic",id+".svg",new XMLSerializer().serializeToString(copy),"image/svg+xml");
}
async function readWave(deck) {
  const wave=await runDeck(deck);
  const signals=Object.fromEntries(wave.variableNames.map((name,i)=>[name,wave.data[i].values]));
  return {signals,time:Array.from(signals.time,t=>t*1e9)};
}
const mode=()=>document.querySelector("#experiment").value;
el("compare").addEventListener("click",()=>{
  const selected=mode(), button=el("compare");
  button.disabled=true;
  el("compare-status").textContent="正在重跑比較條件";
  queue=queue.then(async()=>{
    const all=await decks;
    const cases=[];
    for(const [id,name] of circuits[selected].variants){
      const {time,signals}=await readWave(all[id]);
      cases.push(selected==="dvfs"?{name:name.replace("／","/"),events:deadlineEvents(time,signals)}:
        {name:id==="level-nominal"?"1.0 V input":"0.55 V input",time,signals});
    }
    const svg=(selected==="dvfs"?deadlineFigure:levelFigure)(cases);
    const link=document.createElement("a");
    link.href=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
    link.download=selected+"-comparison.svg";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),5000);
    el("compare-status").textContent="比較圖已匯出";
  }).catch(()=>{
    el("compare-status").textContent="比較圖匯出失敗，請重試";
  }).finally(()=>{button.disabled=false;});
});
const generatedCases={
  "power-gate":{
    deck:powerDeck,wave:powerWaveform,circuit:powerSchematic,suffix:"wake",
    columns:[["v(active)","active_V"],["v(virt)","virtual_rail_V"],["v(core)","core_supply_V"]],
    readings:(time,signals,id)=>{
      const ps=value=>(value*1000).toFixed(1)+" ps";
      return [["ngspice 喚醒",ps(powerMetrics(time,signals).delay)],["RC 手算",ps(predict(id).delay)]];
    },
  },
  "dff-control":{
    deck:resetDeck,wave:resetWaveform,circuit:resetCircuit,suffix:"timing",readings:resetReadout,
    columns:[["v(clk)","clk_V"],["v(ctl)","control_V"],["v(d)","d_V"],["v(qm)","qm_V"],["v(q)","q_V"]],
  },
};

function redraw() {
  const selected=mode();
  const id=select.value;
  const stamp=++request;
  el("status").textContent="正在重跑 ngspice";
  delete el("status").dataset.ready;
  el("deck").hidden=el("schematic").hidden=el("wave-download").hidden=el("data-download").hidden=true;
  plot.replaceChildren();
  setMetrics([]);
  root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:null}));
  queue=queue.then(async()=>{
    if(stamp!==request || root.hidden) return;
    const generated=generatedCases[selected];
    const deck=generated?generated.deck(id):(await decks)[id];
    const {signals,time}=await readWave(deck);
    if(stamp!==request || root.hidden) return;
    if(generated){
      const wave=generated.wave(time,signals,id);
      const graphic=new DOMParser().parseFromString(wave,"image/svg+xml").documentElement;
      plot.setAttribute("viewBox",graphic.getAttribute("viewBox"));
      plot.setAttribute("aria-label",graphic.getAttribute("aria-label"));
      plot.innerHTML=graphic.innerHTML;
      setMetrics(generated.readings(time,signals,id));
      const csv=["time_ns,"+generated.columns.map(([,name])=>name).join(","),
        ...time.map((t,i)=>[t,...generated.columns.map(([key])=>signals[key][i])].join(","))].join("\n")+"\n";
      const stem=id+"-"+generated.suffix;
      download("wave-download",stem+".svg",wave,"image/svg+xml");
      download("data-download",stem+".csv",csv,"text/csv");
    }else{
      const items=selected==="dvfs"?deadlineMetrics(time,signals):levelMetrics(time,signals);
      draw(time,signals,selected);
      setMetrics(items);
    }
    download("deck",id+".cir",deck,"text/plain");
    root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:deck}));
    if(generated)download("schematic",id+".svg",generated.circuit(id),"image/svg+xml");
    else exportCircuit(id);
    el("status").textContent="波形已更新";
    el("status").dataset.ready="true";
  }).catch(()=>{
    if(stamp===request && !root.hidden) el("status").textContent="模擬失敗，請重新整理後再試。";
  });
}
select.addEventListener("change",()=>{
  const state=new URL(location.href);
  state.searchParams.set("condition",select.value);
  history.replaceState(history.state,"",state);
  redraw();
});
export function update() {
  const {title,note,variants,traces}=circuits[document.querySelector("#experiment").value];
  const condition=new URL(location.href).searchParams.get("condition");
  el("experiment-title").textContent=title;
  el("note").textContent=note;
  select.replaceChildren(...variants.map(([key,name])=>new Option(name,key)));
  select.value=variants.some(([key])=>key===condition)?condition:variants[0][0];
  select.disabled=false;
  const hasExports=Object.hasOwn(generatedCases,mode());
  el(hasExports?"power-resources":"inline-resources").append(el("resources-content"));
  el("compare").hidden=hasExports;
  el("compare-status").textContent="";
  el("legend").replaceChildren(...traces.map(([,name],i)=>{
    const item=document.createElement("span");
    item.style.color=colors[i];
    item.textContent=name;
    return item;
  }));
  redraw();
}
