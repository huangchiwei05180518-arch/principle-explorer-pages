import {edgeTime,simulate} from "./dff-model.mjs";
import {fileLink,waveCsv,waveSvg} from "./evidence.mjs";

const root=document.getElementById("a6-workspace");
const field=name=>root.querySelector("#a6-"+name);
const mode=field("mode");
const slider=field("offset");
const chart=root.querySelector("svg");
const download=Object.fromEntries(["deck","csv","wave"].map(key=>[key,document.getElementById("a6-"+key)]));
const settings={
  reference:{start:1610, ticks:[1650,1800,2000,2200],guide:"D 先穩定為 1。量 CLK 上升到 Q 上升的間隔。"},
  setup:{start:1950,ticks:[1960,2000,2080,2160,2240],offset:-5,guide:"移動要擷取的 D 上升緣。負值表示 D 在 CLK 之後才到。"},
  hold:{start:1950,ticks:[1960,2000,2080,2160,2240],offset:6,guide:"D 先升到 1，再移動下一筆資料的下降緣。"},
};
let sequence=0, timer, reference;
const signed=n=>n<0?"−"+Math.abs(n):String(n);

function requestOptions(){
  const query=new URL(location.href).searchParams;
  const kind=query.get("timing");
  mode.value=Object.hasOwn(settings,kind)?kind:"reference";
  const offset=query.get("offset");
  slider.value=offset!==null && /^-?\d+$/.test(offset) ? offset : settings[mode.value].offset ?? 0;
}

function syncUrl(){
  const url=new URL(location.href);
  if(url.searchParams.get("experiment")!=="dff")return;
  if(mode.value==="reference"){
    url.searchParams.delete("timing");
    url.searchParams.delete("offset");
  }else{
    url.searchParams.set("timing",mode.value);
    url.searchParams.set("offset",slider.value);
  }
  history.replaceState(history.state,"",url);
}

function draw(kind,wave){
  const spec=settings[kind],x0=49,x1=403,end=2270;
  const x=t=>x0+(t-spec.start)*(x1-x0)/(end-spec.start);
  const text=(a,b,value,attrs="")=>`<text x="${a}" y="${b}" ${attrs}>${value}</text>`;
  const traces=["d","clk","q"].map((signal,row)=>{
    const y=46+row*42;
    const values=wave.values(signal);
    const color=["#275c53","#5b4f88","#a13c1f"][row];
    const crossing=row===0?(kind==="hold"?wave.dFall:wave.dRise):row===1?wave.clk:wave.qCross;
    let line="";
    for(let i=0;i<wave.time.length;i++){
      const t=wave.time[i];
      if(t<spec.start || t>end)continue;
      line+=(line?"L":"M")+x(t).toFixed(1)+","+(y-26*values[i]/1.8).toFixed(1);
    }
    const point=crossing!==null && crossing>=spec.start && crossing<=end
      ? `<path d="M${x(crossing)} ${y-13}V141" stroke="${color}" stroke-dasharray="4 3" opacity=".55"/><circle cx="${x(crossing)}" cy="${y-13}" r="4.2" fill="${color}"/>`
      : "";
    return text(3,y-6,signal.toUpperCase())+
      `<path d="M${x0} ${y}H${x1}" stroke="#b5c4c2"/><path d="M${x0} ${y-13}H${x1}" stroke="#d5dfdc" stroke-dasharray="3 4"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2.6"/>${point}`;
  });
  const ticks=spec.ticks.map(t=>text(x(t),158,t,'text-anchor="middle"')).join("");
  const crossing=kind==="setup"?wave.dRise:kind==="hold"?wave.dFall:wave.qCross;
  const delta=kind==="setup"?wave.clk-crossing:crossing-wave.clk;
  let bracket="";
  if(crossing!==null){
    const a=x(wave.clk), b=x(crossing);
    const label=(kind==="reference"?"Clock-to-Q":kind==="setup"?"Setup":"Hold")+" "+signed(Number(delta.toFixed(kind==="reference"?2:0)))+" ps";
    bracket=`<path d="M${a} 165v9m0-4H${b}m0-5v9" fill="none" stroke="#405558"/>`+text((a+b)/2,189,label,'text-anchor="middle"');
  }
  chart.innerHTML=traces.join("")+ticks+text(402,158,"ps")+bracket;
  chart.setAttribute("aria-label",`D、CLK、Q 波形。CLK 於 2000 ps 交越。 ${wave.delay===null?"Q 無上升交越。":"Clock-to-Q "+wave.delay.toFixed(2)+" ps。"}`);
}

async function measure(kind,offset,version){
  try{
    reference ||= simulate(1650).catch(error=>{reference=undefined;throw error;});
    const baseline=await reference;
    if(version!==sequence || root.hidden)return;
    const run=kind==="reference"?baseline:await (kind==="setup"?simulate(edgeTime-offset):simulate(1650,edgeTime+offset));
    if(version!==sequence || root.hidden)return;
    const limit=1.1*baseline.delay;
    const passed=run.qHighThroughout && run.stored>=1.62 && run.delay<=limit;
    draw(kind,run);
    const delay=run.delay===null?"Q 無上升交越":`Clock-to-Q ${run.delay.toFixed(2)} ps`;
    field("status").textContent=`${passed?"擷取通過":"擷取失敗"} · ${delay}`;
    field("status").dataset.result=passed?"pass":"fail";
    const stem="dff-"+kind+(kind==="reference"?"":"-"+offset);
    fileLink(download.deck,stem+".cir",run.deck);
    const signals=["d","clk","qm","q"].map(name=>[name,run.values(name)]);
    fileLink(download.csv,stem+".csv",waveCsv(run.time,signals),"text/csv");
    fileLink(download.wave,stem+".svg",waveSvg(chart),"image/svg+xml");
  }catch{
    if(version===sequence && !root.hidden)field("status").textContent="模擬未完成，請再調整一次或重新整理。";
  }finally{
    if(version===sequence)chart.removeAttribute("aria-busy");
  }
}

function refresh(){
  const kind=mode.value,offset=Number(slider.value),version=++sequence;
  field("offset-control").hidden=kind==="reference";
  field("offset-label").textContent=kind==="setup"?"Setup":"Hold";
  field("offset-value").value=signed(offset)+" ps";
  slider.setAttribute("aria-valuetext",signed(offset)+" ps");
  field("guide").textContent=settings[kind].guide;
  field("status").textContent="正在計算波形…";
  field("status").removeAttribute("data-result");
  chart.setAttribute("aria-busy","true");
  for(const link of Object.values(download))link.hidden=true;
  clearTimeout(timer);
  timer=setTimeout(()=>measure(kind,offset,version),70);
}

mode.addEventListener("change",()=>{
  slider.value=settings[mode.value].offset??0;
  syncUrl();
  refresh();
});
slider.addEventListener("input",refresh);
slider.addEventListener("change",syncUrl);
export function update(){
  requestOptions();
  root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:"Static master slave DFF timing test"}));
  refresh();
}

