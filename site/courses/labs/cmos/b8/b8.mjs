import {fileLink,waveSvg} from "../a6/evidence.mjs";
import {makeDeck} from "../b4/sram-model.mjs";
import {runDeck} from "../spice-session.mjs";
import {build8T} from "./deck.mjs";

const root=document.getElementById("b8-workspace");
const by=id=>document.getElementById("b8-"+id);
const control=by("case");
const plot=root.querySelector("svg");
const cases={
    "6t-zero":{bit:0,selected:true,line:"bl",word:"wl",label:"6T · 0",color:"#92512f",dash:"none",guide:"BL 經存取管和下拉管放電，也把 Q 往上抬。"},
    "8t-zero":{bit:0,selected:true,line:"rbl",word:"rwl",label:"8T · 0",color:"#087869",dash:"none",guide:"RWL 與 QB 都為高，RBL 放電。QB 只接下管閘極。"},
    "8t-one":{bit:1,selected:true,line:"rbl",word:"rwl",label:"8T · 1",color:"#5d548f",dash:"7 4",guide:"RWL 為高，QB 為低。下管關閉，RBL 維持高電位。"},
    "8t-unselected":{bit:0,selected:false,line:"rbl",word:"rwl",label:"8T · idle",color:"#395c76",dash:"2 3",guide:"RWL 為低，上管關閉。RBL 維持高電位。"},
};
let runs, version=0;

async function simulate([id,condition]){
    const {bit,selected,line,word}=condition;
    const deck=id==="6t-zero"?makeDeck({id:"8T comparison",width:1},"read",400):build8T(bit,selected);
    const wave=await runDeck(deck);
    const columns=Object.fromEntries(wave.variableNames.map((name,i)=>[name,wave.data[i].values]));
    const time=columns.time.map(t=>t*1e12);
    const signals=[word,line,"q","qb"].map(name=>columns["v("+name+")"]);
    if(time.at(-1)<1999.99||signals.some(signal=>signal.length!==time.length||signal.some(v=>!Number.isFinite(v))))
        throw Error("Invalid SRAM read simulation");
    const [,read,q,qb]=signals;
    const sample=1100;
    const at=time.findIndex(t=>t>=sample);
    const voltage=read[at-1]+(read[at]-read[at-1])*(sample-time[at-1])/(time[at]-time[at-1]);
    const delta=Math.max(...q.map(v=>Math.abs(v-1.8*bit)));
    const retained=bit?q.at(-1)>=1.62&&qb.at(-1)<=.18:q.at(-1)<=.18&&qb.at(-1)>=1.62;
    return {id,deck,time,signals,voltage,delta,retained,...condition};
}

function draw(results,active){
    const text=(x,y,value,anchor="start")=>`<text x="${x}" y="${y}" text-anchor="${anchor}">${value}</text>`;
    const x=t=>48+(t-980)*354/190;
    const markup=[text(48,17,"Read line (V)"),text(48,117,"Q for stored 0 (V)"),text(402,208,"ps","end")];
    for(const [panel,top,bottom,ticks] of [[0,27,92,[0,.9,1.8]],[1,127,183,[0,.15,.3]]]){
        const y=v=>bottom-(bottom-top)*v/(panel?.35:1.8);
        for(const v of ticks)markup.push(`<path d="M48 ${y(v)}H402" stroke="#d4ddda"/>`,text(42,y(v)+5,v.toFixed(panel?2:1),"end"));
        markup.push(`<path d="M${x(1000)} ${top}V${bottom}" stroke="#6c748b" stroke-dasharray="4 3"/>`);
        const visible=panel?results.filter(run=>run.selected&&run.bit===0):results;
        const ordered=[...visible.filter(run=>run.id!==active),...visible.filter(run=>run.id===active)];
        for(const run of ordered){
            const signal=run.signals[panel?2:1];
            const points=[];
            run.time.forEach((t,i)=>{
                if(t>=980 && t<=1170)points.push((points.length?"L":"M")+x(t).toFixed(2)+","+y(signal[i]).toFixed(2));
            });
            markup.push(`<path d="${points.join("")}" fill="none" stroke="${run.color}" stroke-width="${run.id===active?3.3:2.15}" stroke-dasharray="${run.dash}"/>`);
        }
    }
    for(const t of [1000,1050,1100,1150])markup.push(text(x(t),208,t,"middle"));
    results.forEach((run,i)=>{
        const a=46+i*93;
        markup.push(`<path d="M${a} 228h16" stroke="${run.color}" stroke-width="2.8" stroke-dasharray="${run.dash}"/>`,text(a+19,233,run.label));
    });
    plot.innerHTML=markup.join("");
}

async function refresh(){
    const id=control.value, stamp=++version;
    const condition=cases[id];
    const selectedDeck=id==="6t-zero"?makeDeck({id:"8T comparison",width:1},"read",400):build8T(condition.bit,condition.selected);
    root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:selectedDeck}));
    by("guide").textContent=condition.guide;
    by("status").textContent="正在量測…";
    for(const name of ["deck","schematic","wave","csv"])by(name).hidden=true;
    plot.setAttribute("aria-busy","true");
    try{
        runs ||= Promise.all(Object.entries(cases).map(simulate)).catch(error=>{runs=undefined;throw error;});
        const results=await runs;
        if(stamp!==version||root.hidden)return;
        const state=results.find(run=>run.id===id);
        draw(results,id);
        const rise=state.delta<.001?"< 1 mV":state.delta.toFixed(3)+" V";
        by("status").textContent=`${state.line.toUpperCase()} ${state.voltage.toFixed(3)} V（1100 ps） · Q 偏移 ${rise} · ${state.retained?"資料保留":"資料翻轉"}`;
        const diagram=document.querySelector("#experiment-diagram svg");
        if(diagram)fileLink(by("schematic"),"sram-"+id+".svg",diagram.outerHTML,"image/svg+xml");
        fileLink(by("deck"),"sram-"+id+".cir",state.deck);
        fileLink(by("wave"),"sram-read-comparison.svg",waveSvg(plot),"image/svg+xml");
        const rows=results.flatMap(({id,time,signals})=>
            Array.from(time,(t,i)=>[id,t,...signals.map(signal=>signal[i])].join(",")));
        fileLink(by("csv"),"sram-read-comparison.csv","condition,time_ps,word_v,read_line_v,q_v,qb_v\n"+rows.join("\n")+"\n","text/csv");
    }catch{
        if(stamp===version&&!root.hidden)by("status").textContent="模擬未完成，請重新選擇條件。";
    }finally{
        if(stamp===version)plot.removeAttribute("aria-busy");
    }
}

control.addEventListener("change",()=>{
    const url=new URL(location.href);
    url.searchParams.set("readCase",control.value);
    history.replaceState(history.state,"",url);
    refresh();
});
export function update(){
    const id=new URLSearchParams(location.search).get("readCase");
    control.value=Object.hasOwn(cases,id)?id:"8t-zero";
    control.disabled=false;
    refresh();
}
