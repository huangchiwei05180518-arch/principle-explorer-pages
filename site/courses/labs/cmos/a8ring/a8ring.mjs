import {fileLink,waveCsv,waveSvg} from "../a6/evidence.mjs";
import {simulateRing} from "./model.mjs";

const root=document.getElementById("a8ring-workspace");
const plot=document.getElementById("a8ring-waveform");
const menu=document.getElementById("a8ring-fanout");
const readout=document.getElementById("a8ring-result");
const by=name=>document.getElementById("a8ring-"+name);
const runs=new Map();
let revision=0;

function draw(run){
    const start=2450,end=4000;
    const x=t=>44+350*(t-start)/(end-start);
    const y=v=>137-102*v/1.8;
    const text=(x,y,value,anchor="start")=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
    let body=text(44,22,"S3 · rising edges at 0.9 V");
    for(const v of [0,.9,1.8])
        body+=`<path d="M44 ${y(v)}H394" stroke="#d4ddda"/>`+text(37,y(v)+5,v.toFixed(1),"end");
    const points=run.time.flatMap((t,i)=>t>=start&&t<=end?[`${x(t).toFixed(2)},${y(run.traces.s3[i]).toFixed(2)}`]:[]);
    body+=`<path d="M${points.join(" ")}" fill="none" stroke="#087869" stroke-width="2.2"/>`;
    body+=run.edges.map(t=>`<circle cx="${x(t)}" cy="${y(.9)}" r="3.4" fill="#a8462b"/>`).join("");
    for(const t of [2500,3000,3500,4000])body+=text(x(t),158,t,"middle");
    body+=text(390,181,"Time (ps)","end")+text(12,205,"Period: "+run.period.toFixed(2)+" ps");
    plot.innerHTML=body;
}

async function render(){
    const current=++revision,f=Number(menu.value);
    readout.textContent="正在重跑 ngspice…";
    for(const key of ["svg","schematic","csv","deck"])by(key).hidden=true;
    plot.setAttribute("aria-busy","true");
    try{
        if(!runs.has(f))runs.set(f,simulateRing(f).catch(error=>{runs.delete(f);throw error;}));
        const run=await runs.get(f);
        if(current!==revision||root.hidden)return;
        draw(run);
        root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:run.deck}));
        readout.textContent=`週期 ${run.period.toFixed(2)} ps · ${run.frequency.toFixed(2)} GHz · 每級平均 ${run.stageDelay.toFixed(2)} ps`;
        const diagram=document.querySelector("#experiment-diagram svg");
        const stem="ring-fo"+f;
        if(diagram)fileLink(by("schematic"),stem+"-wires.svg",diagram.outerHTML,"image/svg+xml");
        fileLink(by("svg"),stem+"-wave.svg",waveSvg(plot),"image/svg+xml");
        fileLink(by("csv"),stem+".csv",waveCsv(run.time,Object.entries(run.traces)),"text/csv");
        fileLink(by("deck"),stem+".cir",run.deck);
    }catch{
        if(current===revision&&!root.hidden)readout.textContent="模擬未完成，請重新切換條件。";
    }finally{
        if(current===revision)plot.removeAttribute("aria-busy");
    }
}

menu.addEventListener("change",()=>{
    const url=new URL(location.href);
    url.searchParams.set("fanout",menu.value);
    history.replaceState(history.state,"",url);
    render();
});
export function update(){
    const value=new URLSearchParams(location.search).get("fanout");
    menu.value=value==="1"?"1":"3";
    menu.disabled=false;
    render();
}
