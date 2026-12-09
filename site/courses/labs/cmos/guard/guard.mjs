import {fileLink} from "../a6/evidence.mjs";
import {rings,ringFigure} from "./model.mjs";

const by=name=>document.getElementById("guard-"+name);
const control=by("ring");

function render(push){
    const key=control.value;
    const ring=rings[key];
    const url=new URL(location.href);
    url.searchParams.set("ring",key);
    if(push)history.replaceState(history.state,"",url);
    const figure=ringFigure(key);
    by("plot").innerHTML=figure;
    by("result").textContent=`${ring.ring} 環接 ${ring.rail}。沿 A–A′ 對照兩側接點與中央的 ${ring.active} 擴散區。`;
    const name="guard-ring-"+key;
    fileLink(by("svg"),name+".svg",figure,"image/svg+xml");
    const evidence={route:url.pathname+url.search,kind:"ideal geometry",ring};
    fileLink(by("json"),name+".json",JSON.stringify(evidence,null,2)+"\n","application/json");
}
control.addEventListener("change",()=>render(true));
export function update(){
    const key=new URLSearchParams(location.search).get("ring");
    control.value=Object.hasOwn(rings,key)?key:"substrate";
    control.disabled=false;
    render(false);
}
