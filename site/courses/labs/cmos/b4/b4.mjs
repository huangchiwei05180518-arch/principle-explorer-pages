import {waveSvg} from "../a6/evidence.mjs";
import {drawSizing} from "./sizing.mjs";
import {dcSweep,makeDeck,simulate} from "./sram-model.mjs";
const root=document.getElementById("b4-workspace");
const by=name=>document.getElementById("b4-"+name);
const mode=by("mode"), width=by("width"), pulse=by("pulse"), snmView=by("snm-view");
const compare=by("compare");
const widths=Array.from(width.options,option=>option.value);
const plot=root.querySelector("svg");
const guides={
    read:"WL 開啟時，比較原為 0 的 Q 被抬高多少。",
    write:"WL 與驅動器都關閉後，看新資料是否留住。",
    snm:"保持關閉 WL。讀取時開啟 WL，並固定兩條位線為 1.8 V。",
};
let version=0, timer, hold, currentCircuit;
const urls=new Map();
const cache=new Map();
const svgText=(x,y,t,attrs="")=>`<text x="${x}" y="${y}" ${attrs}>${t}</text>`;
function cached(key,fn){
    if(!cache.has(key))cache.set(key,fn().catch(error=>{cache.delete(key);throw error;}));
    return cache.get(key);
}
function download(id,text,name,contentType="text/plain"){
    const link=by(id);
    if(urls.has(id))URL.revokeObjectURL(urls.get(id));
    const url=URL.createObjectURL(new Blob([text],{type:contentType}));
    urls.set(id,url);
    link.href=url;
    link.download=name;
    link.hidden=false;
}
function setUrl(){
    const url=new URL(location.href);
    url.searchParams.set("operation",mode.value);
    url.searchParams.set("wa",width.value);
    if(mode.value==="write")url.searchParams.set("pulse",pulse.value);
    else url.searchParams.delete("pulse");
    if(mode.value==="snm" && snmView.value==="hold")url.searchParams.set("snmView","hold");
    else url.searchParams.delete("snmView");
    if(mode.value!=="snm" && compare.checked)url.searchParams.set("compare","1");
    else url.searchParams.delete("compare");
    history.replaceState(history.state,"",url);
}
function waveform(wave,op,wlWidth){
    plot.setAttribute("viewBox","0 0 420 182");
    const writing=op==="write";
    const start=970,end=writing?Math.max(1140,1030+wlWidth):1410;
    const xmax=396;
    const top=23, bottom=131, left=44, maxV=writing?1.8:0.5;
    const x=t=>left+(t-start)/(end-start)*(xmax-left);
    const y=v=>bottom-(bottom-top)*v/maxV;
    const traces=writing?[["q","#087869"],["qb","#a8462b"]]:[["q","#087869"]];
    const g=[svgText(6,16,"V"),svgText(402,151,"ps")];
    for(const v of writing?[0,.6,1.2,1.8]:[0,.1,.2,.3,.4,.5]){
        g.push(`<path d="M${left} ${y(v)}H${xmax}" stroke="#d4ddda"/>`,svgText(6,y(v)+5,v.toFixed(1)));
    }
    for(const t of writing?[1000,1040,1080,1120]:[1000,1100,1200,1300,1400]){
        g.push(svgText(x(t),151,t,'text-anchor="middle"'));
    }
    g.push(`<path d="M${x(1000)} ${top}V${bottom}M${x(1000+wlWidth)} ${top}V${bottom}" stroke="#6c748b" stroke-dasharray="4 3"/>`);
    traces.forEach(([name,color],j)=>{
        const v=wave.values(name);
        const points=[];
        wave.time.forEach((t,i)=>{if(t>=start&&t<=end)points.push((points.length?"L":"M")+x(t).toFixed(2)+","+y(v[i]).toFixed(2));});
        g.push(`<path d="${points.join("")}" fill="none" stroke="${color}" stroke-width="2.7"/>`);
        const base=left+j*64;
        g.push(`<path d="M${base} 170h14" stroke="${color}" stroke-width="2.7"/>`,svgText(base+19,175,name.toUpperCase()));
    });
    plot.innerHTML=g.join("");
    plot.setAttribute("aria-label",writing?"Q、QB 的寫入波形，虛線為 WL 開啟與關閉":"讀取時 Q 的抬升波形");
}
function snm(data){
    const {x,y}=data;
    const reversed=new Map(Array.from(y,(volts,i)=>[volts,x[i]]));
    const ix=[...reversed.keys()].sort((a,b)=>a-b);
    const iy=ix.map(v=>reversed.get(v));
    function lerp(a,b,t){
        let l=0,h=a.length-1;
        while(h-l>1){const m=(h+l)>>1;if(a[m]>t)h=m;else l=m;}
        return b[l]+(b[h]-b[l])*(t-a[l])/(a[h]-a[l]);
    }
    const upper=t=>lerp(ix,iy,t);
    const trip=x.findIndex((v,i)=>y[i]<v);
    const limit=Math.min(x.at(-1),ix.at(-1));
    let best={left:0,bottom:0,side:0};
    for(let i=trip;i<x.length&&x[i]<limit;i++){
        const left=x[i],bottom=y[i];
        if(bottom>=upper(left))continue;
        let l=0,h=limit-left;
        for(let k=0;k<24;k++){
            const side=(l+h)/2;
            if(bottom+side<=upper(left+side))l=side;else h=side;
        }
        if(l>best.side)best={left,bottom,side:l};
    }
    return best;
}
function butterfly(data,square,holdSquare,readSquare,holding){
    plot.setAttribute("viewBox","0 0 315 182");
    const x=v=>174+v/1.8*121, y=v=>139-v/1.8*121;
    const g=[svgText(115,21,"QB (V)",'text-anchor="end"'),svgText(251,175,"Q (V)"),
        svgText(14,72,"Hold"),svgText(74,72,Math.round(holdSquare.side*1000)+" mV"),
        svgText(14,103,"Read"),svgText(74,103,Math.round(readSquare.side*1000)+" mV")];
    for(const v of [0,.6,1.2,1.8]){
        g.push(`<path d="M${x(v)} 18V139M174 ${y(v)}H295" stroke="#d4ddda"/>`,svgText(x(v),156,v.toFixed(1),'text-anchor="middle"'),svgText(158,y(v)+5,v.toFixed(1),'text-anchor="end"'));
    }
    const size=square.side/1.8*121;
    for(const [left,bottom] of [[square.left,square.bottom],[square.bottom,square.left]]){
        g.push(`<rect x="${x(left)}" y="${y(bottom+square.side)}" width="${size}" height="${size}" fill="#f2d4be" stroke="#ac552c"/>`);
    }
    for(const [a,b,color] of [[data.x,data.y,"#087869"],[data.y,data.x,"#694c91"]]){
        const path=Array.from(a,(v,i)=>(i?"L":"M")+x(v).toFixed(2)+","+y(b[i]).toFixed(2)).join("");
        g.push(`<path d="${path}" fill="none" stroke="${color}" stroke-width="2.3"/>`);
    }
    plot.innerHTML=g.join("");
    plot.setAttribute("aria-label",(holding?"保持":"讀取")+" SNM 蝴蝶圖，陰影為兩瓣中最大的正方形，圖左列出保持與讀取讀值");
}
function runTransient(cell,op,duration){
    const run=()=>simulate(cell,op,duration);
    return op==="read"?cached("read:"+cell.width,run):run();
}
async function measure(op,cell,pulseWidth,comparing,stamp){
    try{
        let result="";
        if(op==="snm"){
            hold ||= dcSweep(1,0).catch(e=>{hold=undefined;throw e;});
            const [withHold,withRead]=await Promise.all([hold,cached("snm:"+cell.width,()=>dcSweep(cell.width,1.8))]);
            if(stamp!==version||root.hidden)return;
            const holding=snm(withHold), reading=snm(withRead);
            const showHold=snmView.value==="hold";
            butterfly(showHold?withHold:withRead,showHold?holding:reading,holding,reading,showHold);
            result=(showHold?"保持 SNM ":"讀取 SNM ")+Math.round((showHold?holding:reading).side*1000)+" mV";
            download("deck",withRead.deck,"sram-read-snm.cir");
            download("hold-deck",withHold.deck,"sram-hold-snm.cir");
            const rows=[["hold",withHold],["read",withRead]].flatMap(([bias,sweep])=>
                Array.from(sweep.x,(volts,i)=>[bias,volts,sweep.y[i]].join(",")));
            download("snm-csv","bias,vin_v,vout_v\n"+rows.join("\n")+"\n","sram-snm-"+width.value+".csv","text/csv");
        }else{
            const duration=op==="write"?pulseWidth:400;
            const selected=widths.indexOf(String(cell.width));
            const waves=comparing
                ?await Promise.all(widths.map(size=>runTransient({...cell,width:Number(size)},op,duration)))
                :[await runTransient(cell,op,duration)];
            if(stamp!==version||root.hidden)return;
            const wave=waves[comparing?selected:0];
            if(comparing){
                drawSizing(plot,waves,widths,op,duration);
                const channels=["q","qb","bl","blb","wl"];
                const rows=waves.flatMap((run,i)=>{
                    const voltages=channels.map(channel=>run.values(channel));
                    return Array.from(run.time,(t,j)=>[widths[i],t,...voltages.map(signal=>signal[j])].join(","));
                });
                download("compare-csv","access_um,time_ps,q_v,qb_v,bl_v,blb_v,wl_v\n"+rows.join("\n")+"\n",
                    "sram-"+op+"-sizes.csv","text/csv");
                result=op==="read"
                    ?"Q 峰值 "+waves.map(run=>run.peak.toFixed(3)).join(" / ")+" V"
                    :"2 ns 寫入結果 "+waves.map(run=>run.success?"成功":"未保留").join(" / ");
            }else waveform(wave,op,duration);
            if(!comparing && op==="read")result="Q 峰值 "+wave.peak.toFixed(3)+" V · 100 ps 位線差 "+wave.differential.toFixed(3)+" V";
            else if(!comparing) {
                result=wave.success?"成功保留 1":"寫入未保留";
                by("status").dataset.result=wave.success?"pass":"fail";
                result+=" · 2 ns 的 Q "+Math.max(0,wave.qFinal).toFixed(3)+" V";
            }
            download("deck",wave.deck,"sram-"+op+".cir");
        }
        const suffix=op==="snm"?snmView.value:comparing?"sizes":width.value;
        download("wave",waveSvg(plot),"sram-"+op+"-"+suffix+".svg","image/svg+xml");
        by("status").textContent=result;
    }catch{
        if(stamp===version && !root.hidden)by("status").textContent="模擬未完成，請再調整條件。";
    }finally{
        if(stamp===version)plot.removeAttribute("aria-busy");
    }
}
function refresh(){
    const op=mode.value, cell={id:"lab",width:Number(width.value)}, duration=Number(pulse.value), stamp=++version;
    by("pulse-field").hidden=op!=="write";
    snmView.hidden=op!=="snm";
    by("compare-field").hidden=op==="snm";
    by("pulse-value").value=duration+" ps";
    pulse.setAttribute("aria-valuetext",duration+" ps");
    by("guide").textContent=guides[op];
    by("status").textContent="正在量測…";
    by("status").removeAttribute("data-result");
    for(const id of ["deck","hold-deck","wave","compare-csv","snm-csv"])by(id).hidden=true;
    plot.setAttribute("aria-busy","true");
    if(currentCircuit!==cell.width){
        currentCircuit=cell.width;
        root.dispatchEvent(new CustomEvent("lab-deck",{bubbles:true,detail:makeDeck(cell,"read",400)}));
        const svg=document.querySelector("#experiment-diagram svg");
        if(svg)download("schematic",svg.outerHTML,"6t-sram-"+width.value+".svg","image/svg+xml");
    }
    clearTimeout(timer);
    timer=setTimeout(()=>measure(op,cell,duration,compare.checked,stamp),65);
}
for(const control of [mode,width,snmView,compare])control.addEventListener("change",()=>{setUrl();refresh();});
pulse.addEventListener("input",refresh);
pulse.addEventListener("change",setUrl);
export function update(){
    const query=new URL(location.href).searchParams;
    mode.value=Object.hasOwn(guides,query.get("operation"))?query.get("operation"):"read";
    width.value=["0.55","1","1.6"].includes(query.get("wa"))?query.get("wa"):"1";
    snmView.value=query.get("snmView")==="hold"?"hold":"read";
    pulse.value=/^\d+$/.test(query.get("pulse")||"")?query.get("pulse"):"32";
    compare.checked=query.get("compare")==="1";
    currentCircuit=undefined;
    refresh();
    for(const input of [mode,width,pulse,snmView,compare])input.disabled=false;
}
