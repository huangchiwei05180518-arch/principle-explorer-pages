import {fileLink} from "../a6/evidence.mjs";
import {finGeometry} from "./model.mjs";

const count=document.getElementById("a8-count");
const plot=document.getElementById("a8-diagram");
const readout=document.getElementById("a8-result");
const xml=(x,y,value,align="start")=>`<text x="${x}" y="${y}" text-anchor="${align}">${value}</text>`;
const rect=(x,y,w,h,fill,attrs="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attrs}/>`;
const line=(d,color="#37564e",attrs="")=>`<path d="${d}" fill="none" stroke="${color}" ${attrs}/>`;
const green="#087366",gate="#654a89";
const scale=.74;

function draw(data){
    const {fins,pitch,thickness,height,length}=data;
    const xStep=pitch*scale, finW=thickness*scale, heightPx=height*scale;
    const center=i=>205+(i-(fins-1)/2)*xStep;
    const start=center(0)-10,end=center(fins-1)+10;
    const substrate=174,top=substrate-heightPx;
    let body=xml(13,20,"Top view · source to drain")+xml(13,125,"A–A′ · across the gate");
    body+=rect(start,32,end-start,65,"#edf4f0");
    for(let i=0;i<fins;i++)body+=rect(center(i)-finW/2,32,finW,65,green);
    body+=rect(start,62,end-start,length*scale,gate,'opacity=".73"');
    body+=line(`M${Math.max(24,start-13)} 65H${Math.min(395,end+13)}`,gate,'stroke-dasharray="4 3"');
    body+=xml(12,69,"A")+xml(405,69,"A′","end");
    body+=line(`M${end} 40H354M${end} 92H354`,"#91a79d");
    body+=xml(405,44,"Source","end")+xml(405,96,"Drain","end")+xml(405,114,"Purple: gate","end");
    body+=rect(start,substrate,end-start,6,"#cfdfd7");
    body+=rect(start,top-6,end-start,substrate-top+6,"#e9e1f0");
    for(let i=0;i<fins;i++)body+=rect(center(i)-finW/2,top,finW,heightPx,green);
    if(fins>1){
        body+=line(`M${center(0)} 137v7m0-3H${center(1)}m0-4v7`,gate);
        body+=xml(Math.max(37,center(0)),200,"Fin pitch: "+pitch+" nm");
    }else body+=xml(13,200,"No second fin to measure");
    const sx=247,sy=228,h=41,w=23;
    body+=line(`M${sx-9} ${sy+h}V${sy-9}h${w+18}v${h+9}`,gate,'stroke-width="6"');
    body+=rect(sx,sy,w,h,green);
    body+=line(`M${sx} ${sy+h}V${sy}h${w}v${h}`,"#ffc083",'stroke-width="2.8"');
    body+=xml(13,232,"One fin · detail")+xml(13,253,"2 × "+height+" + "+thickness+" = "+data.perFin+" nm");
    body+=xml(287,231,"Top "+thickness+" nm")+xml(287,254,"Each side "+height+" nm");
    plot.innerHTML=`<g font-family="system-ui, sans-serif" font-size="14" fill="#203940">${body}</g>`;
}

function render(){
    const data=finGeometry(Number(count.value));
    draw(data);
    readout.textContent=`${data.fins} 鰭 · 等效寬度 ${data.effectiveWidth} nm · 外緣跨度 ${data.span} nm`;
    fileLink(document.getElementById("a8-svg"),"finfet-geometry.svg",new XMLSerializer().serializeToString(plot),"image/svg+xml");
    fileLink(document.getElementById("a8-json"),"finfet-geometry.json",JSON.stringify(data,null,2)+"\n","application/json");
}
count.addEventListener("change",()=>{
    const url=new URL(location.href);
    url.searchParams.set("fins",count.value);
    history.replaceState(history.state,"",url);
    render();
});
export function update(){
    const requested=new URLSearchParams(location.search).get("fins");
    count.value=/^(?:[1-9]|1[0-6])$/.test(requested??"")?requested:"4";
    count.disabled=false;
    render();
}
