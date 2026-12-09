import {ids928,plot928,read928} from "./fig928.mjs";
import {fig928SchematicSvg} from "../wired-experiments.mjs";
import {fixedId,fig927Plot,validateFig927} from "./fig927.mjs";
import {fig927SchematicSvg} from "../wired-experiments.mjs";
import {id as effortId,evaluate,ratio,schematic} from "./pseudo-effort.mjs";
import {runDeck} from "../spice-session.mjs";
import {fileLink,waveCsv,waveSvg} from "../a6/evidence.mjs";

const colors = ["#087869", "#aa4b28", "#566c79"];
const experiments = {
  pseudo: {
    title: "Pseudo-NMOS",
    axis: "Vin (V)",
    ticks: [0, .6, 1.2, 1.8],
    x: "v(a)",
    scale: 1,
    traces: [["v(y)", "輸出 Y"]],
    readings: ["輸出低電位", "靜態電流"],
    variants: [["pseudo-weak", "PMOS 0.25 µm"], ["pseudo-medium", "PMOS 0.50 µm"], ["pseudo-strong", "PMOS 1.00 µm"], [effortId, "講義尺寸 · 上升／下降邏輯努力"]],
    note: "只改上拉 PMOS 的寬度。讀值取輸入掃到 1.8 V 的最後一點。",
    measure: v => [volts(v["v(y)"].at(-1)), (-v["i(vdd)"].at(-1)*1e6).toFixed(2)+" µA"],
  },
  sharing: {
    title: "電荷分享與 keeper",
    axis: "Time (ns)",
    ticks: [0, 2, 4, 6],
    x: "time",
    scale: 1e9,
    traces: [["v(d)", "動態 D"], ["v(x)", "內部 X"], ["v(a)", "輸入 A"]],
    readings: ["評估段最低 D", "4.8 ns 的 D"],
    variants: [["share-floating", "保持高位 · 無 keeper"], ["share-keeper", "保持高位 · 加 keeper"],
      ["share-floating-discharge", "應放電 · 無 keeper"], ["share-keeper-discharge", "應放電 · 加 keeper"]],
    note: "A 約在 2 ns 拉高，B 始終為低。觀察 D 和 X 分享電荷後，D 是否能回到高電位。",
    measure: v => [
      volts(Math.min(...v["v(d)"].filter((_,i)=>v.time[i]>=1.9e-9 && v.time[i]<=4.9e-9))),
      volts(at(v, "v(d)", 4.8)),
    ],
  },
  domino: {
    title: "兩級 Domino",
    axis: "Time (ns)",
    ticks: [0, 2, 4, 6],
    x: "time",
    scale: 1e9,
    traces: [["v(d2)", "第二級 D2"], ["v(a)", "輸入 A"], ["v(clk)", "時鐘"]],
    readings: ["1.8 ns 的 D2", "4.8 ns 的 D2"],
    variants: [["domino-bare", "直接串接 · A 上升"], ["domino-buffered", "有級間反相器 · A 上升"], ["domino-buffered-idle", "有級間反相器 · A 保持低"], [fixedId, "圖 9.27 · 直接串接 · A 固定高"],[ids928[0], "圖 9.28 · 兩級 Domino · A、B、C 固定高"],[ids928[1], "圖 9.28 · 同一接線 · C 固定低"]],
    note: "評估約從 1 ns 開始。選擇 A 上升的條件時，A 約在 2 ns 才到達。先看 1.8 ns 的 D2，可判斷第二級有沒有提早放電。",
    measure: v => [volts(at(v, "v(d2)", 1.8)),volts(at(v, "v(d2)", 4.8))],
  },
};
const fixedFig927={
  readings:["評估後段 · Y（4.8 ns）","下次預充 · Y（5.8 ns）"],
  note:"A 從預充前就固定高。φ 上升時 X 尚高，第二級 N1 暫時導通，Y 誤放電；X 變低後 Y 不會立刻恢復。波形虛線只提示 Y 應保持高，並非模擬曲線。尺寸與時間是示意設定。",
  measure:v=>{const s=validateFig927(v);return [volts(s[3][4]),volts(s[4][4])];}
};
function fig928Case(allHigh){
 return {
  readings:["評估後段 · X（4.8 ns）","評估後段 · Z（4.8 ns）"],
  note:"兩級共用 φ；W、Y 是動態節點，X、Z 是反相器輸出。預充是 W、Y 高，X、Z 低；評估時比較是否能沿 W → X → Y → Z 傳到第二級。尺寸與時刻是示意設定。",
  measure:v=>{const s=read928(v,allHigh).samples[3];return [volts(s[3]),volts(s[5])];}
 };
}
const discharge = {
  ...experiments.sharing,
  range:[1.95,2.20],
  ticks:[1.95,2,2.05,2.10,2.15,2.20],
  traces: [["v(d)", "動態 D"], ["v(o)", "輸出 O"], ["v(a)", "輸入 A"]],
  readings: ["A 到 D 的 0.9 V 延遲", "A 到 O 的 0.9 V 延遲"],
  note: "B 先拉高，A 到達後下拉路徑接通。D 要降、O 要升。以 A 的 0.9 V 交越為計時起點。",
  measure: v => {
    const start = crossing(v, "v(a)", true);
    return [crossing(v, "v(d)", false), crossing(v, "v(o)", true)]
      .map(t => ((t-start)*1e12).toFixed(1)+" ps");
  },
};
function crossing(v, key, rises) {
  const values = v[key];
  const i = v.time.findIndex((time, j) => time>=2e-9 &&
    (rises ? values[j-1]<.9 && values[j]>=.9 : values[j-1]>.9 && values[j]<=.9));
  if (i<1) throw Error("Missing 0.9 V crossing");
  return v.time[i-1]+(v.time[i]-v.time[i-1])*(.9-values[i-1])/(values[i]-values[i-1]);
}
const volts = value => Math.max(0, value).toFixed(3) + " V";
const root = document.querySelector("#a5-workspace");
const get = id => root.querySelector("#a5-" + id);
const select = get("case");
const chart = root.querySelector("svg");
const legend = root.querySelector(".legend");
const exports = ["deck","wave","csv"].map(get);
const status = get("status");
const fields = [get("value-a"),get("value-b")];
let mode, selectedRun = 0;
let queue = Promise.resolve();

const ready = fetch(new URL("decks.json", import.meta.url)).then(r=>{
  if (!r.ok) throw Error("Cannot load experiment netlists");
  return r.json();
});
ready.catch(()=>{});

function at(v,key,ns) {
  const t=ns*1e-9;
  const i=v.time.findIndex(sample=>sample>=t);
  if(i<1) throw Error("Missing time sample");
  return v[key][i-1]+(v[key][i]-v[key][i-1])*(t-v.time[i-1])/(v.time[i]-v.time[i-1]);
}

function draw(v, experiment, readings) {
  const [min,max]=experiment.range??[0,experiment.ticks.at(-1)];
  const drawX = x => 38+(x-min)*349/(max-min);
  chart.setAttribute("viewBox","0 0 420 "+(experiment===discharge?228:205));
  const drawY = y => 166 - y * 75;
  const line = (x1,y1,x2,y2,color,dash="") =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" fill="none" stroke="${color}" stroke-dasharray="${dash}"/>`;
  const label = (x,y,s) => `<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
  let plot = '<defs><clipPath id="a5-wave-window"><rect x="38" y="16" width="349" height="152"/></clipPath></defs>'+line(38,20,38,166,"#667c76")+line(38,166,387,166,"#667c76");
  for(const y of [0,.9,1.8]) {
    plot+=line(38,drawY(y),387,drawY(y),"#a8b8b0",y===.9?"5 4":"")+label(19,drawY(y)+5,y);
  }
  for(const tick of experiment.ticks) {
    plot+=line(drawX(tick),166,drawX(tick),171,"#667c76")+label(drawX(tick),187,tick);
  }
  plot+=label(213,202,experiment.axis)+label(18,18,"V");
  const samples = experiment===experiments.domino ? [["v(d2)",1.8],["v(d2)",4.8]]
    : experiment===experiments.sharing ? [["v(d)",4.8]] : [];
  for(const [,ns] of samples) plot+=line(drawX(ns),20,drawX(ns),166,"#9ba8a3","3 4");
  experiment.traces.forEach(([key],j)=>{
    const points=[];
    const times=v[experiment.x], values=v[key];
    for(let i=0;i<times.length;i++) {
      const x=times[i]*experiment.scale;
      if(experiment===discharge ? x<min-.004||x>max+.004 : i%3 && i!==times.length-1) continue;
      points.push(drawX(x).toFixed(2)+","+drawY(values[i]).toFixed(2));
    }
    plot+=`<polyline clip-path="url(#a5-wave-window)" points="${points.join(" ")}" stroke="${colors[j]}" stroke-width="2.4" fill="none"/>`;
  });
  for (const [key,ns] of samples)
    plot+=`<circle cx="${drawX(ns)}" cy="${drawY(at(v,key,ns))}" r="4" fill="${colors[0]}"/>`;
  if(experiment===discharge) {
    for(const [i,key] of ["v(d)","v(o)","v(a)"].entries()){
      const t=crossing(v,key,key!=="v(d)");
      plot+=`<circle cx="${drawX(t*1e9)}" cy="${drawY(.9)}" r="3.6" fill="${colors[i]}"/>`;
    }
    for(const [i,name] of ["D · dynamic","O · output","A · input"].entries()){
      const x=60+i*132;
      plot+=line(x-25,218,x-12,218,colors[i])+label(x+34,223,name);
    }
  }
  chart.innerHTML=plot;
  chart.setAttribute("aria-label",experiment.readings.map((label,i)=>label+" "+readings[i]).join("，"));
}

function run() {
  const request=++selectedRun;
  const id=select.value;
  const analytic=id===effortId;
  chart.closest(".experiment-plot").hidden=analytic;
  get("spice-files").hidden=analytic;
  get("schematic").hidden=true;
  get("exports").querySelector("summary").textContent=analytic?"下載接線圖":"下載本次模擬";
  if(analytic){
    const v=evaluate(), svg=schematic(window.CmosSchematic);
    get("label-a").textContent="下降邏輯努力";
    get("label-b").textContent="上升邏輯努力";
    fields[0].textContent=ratio(v.gd);
    fields[1].textContent=ratio(v.gu);
    get("note").textContent="講義的相對寬度模型：輸入電容 (4/3)C₀，下降淨電流 I，上升電流 I/3。邏輯努力是無單位的比值，不是 SPICE 波形或延遲。";
    status.textContent="已更新講義解析模型";
    fileLink(get("schematic"),effortId+".svg",svg,"image/svg+xml");
    root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:{kind:effortId,svg}}));
    return;
  }
  const fixed=id===fixedId, fig928=ids928.includes(id), allHigh=id===ids928[0];
  const experiment=fig928 ? fig928Case(allHigh) : fixed ? fixedFig927 : mode==="sharing" && id.endsWith("-discharge") ? discharge : experiments[mode];
  get("label-a").textContent=experiment.readings[0];
  get("label-b").textContent=experiment.readings[1];
  get("note").textContent=experiment.note;
  legend.replaceChildren(...(experiment.traces??[]).map(([,name],i)=>{
    const span=document.createElement("span");
    span.textContent=name;
    span.style.color=colors[i];
    return span;
  }));
  fields.forEach(e=>{e.textContent="—";});
  for(const link of exports)link.hidden=true;
  get("time-data").hidden=true;
  legend.hidden=fig928||fixed||experiment===discharge;
  root.dispatchEvent(new CustomEvent("lab-deck", {bubbles:true,detail:null}));
  chart.replaceChildren();
  chart.setAttribute("aria-label","正在計算波形");
  status.textContent="正在重跑 ngspice";
  queue=queue.then(async()=>{
    if(request!==selectedRun) return;
    const deck=(await ready)[id];
    if(request!==selectedRun) return;
    const wave = await runDeck(deck);
    if(request!==selectedRun) return;
    const traces=Object.fromEntries(wave.variableNames.map((key,i)=>[key,wave.data[i].values]));
    const readings=experiment.measure(traces);
    const fig=fig928?plot928(traces,allHigh):fixed?fig927Plot(traces):null;
    if(fig){chart.setAttribute("viewBox",fig.viewBox);chart.setAttribute("aria-label",fig.aria);chart.innerHTML=fig.body;}
    else draw(traces, experiment, readings);
    readings.forEach((v,i)=>{fields[i].textContent=v;});
    status.textContent="波形已更新";
    fileLink(get("deck"),id+".cir",deck);
    fileLink(get("wave"),id+".svg",fig?.svg??waveSvg(chart),"image/svg+xml");
    if(fig)fileLink(get("schematic"),id+"-circuit.svg",fig928?fig928SchematicSvg(deck):fig927SchematicSvg(deck),"image/svg+xml");
    if(fig928||fixed||experiment===discharge){
      const signals=Object.entries(traces).filter(([name])=>name!=="time");
      fileLink(get("csv"),id+".csv",waveCsv(traces.time.map(t=>t*1e12),signals),"text/csv");
      get("time-data").hidden=false;
    }
    root.dispatchEvent(new CustomEvent("lab-deck", {bubbles:true,detail:deck}));
  }).catch(()=>{
    if(request===selectedRun) status.textContent="模擬失敗。請切換條件或重新整理後再試。";
  });
}

function show() {
  const target=document.querySelector("#experiment").value;
  if (!Object.hasOwn(experiments,target)) return;
  mode=Object.hasOwn(experiments,target)?target:"pseudo";
  const experiment=experiments[mode];
  get("experiment-title").textContent=experiment.title;
  select.replaceChildren(...experiment.variants.map(([key,name])=>new Option(name,key)));
  const preferred=new URLSearchParams(location.search).get("a5Case");
  if(experiment.variants.some(([key])=>key===preferred))select.value=preferred;
  select.disabled=false;
  run();
}
select.addEventListener("change",()=>{
  const url=new URL(location.href);
  url.searchParams.set("a5Case",select.value);
  history.replaceState(history.state,"",url);
  run();
});
export {show as update};
