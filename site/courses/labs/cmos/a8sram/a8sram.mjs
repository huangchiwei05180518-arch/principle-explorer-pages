import {fileLink} from "../a6/evidence.mjs";
import {finfetCellSchematic} from "../b4/schematic.mjs";
import {cellGeometry,cellLayout} from "./model.mjs";

const by=id=>document.getElementById("a8sram-"+id);
const profile=by("cell"), focus=by("focus");
const diagram=document.getElementById("experiment-diagram");
const labels={core:"四顆核心管",access:"兩顆存取管",shared:"共享接點"};

function render(){
    const data=cellGeometry(profile.value);
    const layout=cellLayout(data,focus.value);
    const circuit=finfetCellSchematic(data);
    by("layout").innerHTML=layout;
    diagram.innerHTML=circuit;
    by("result").textContent=focus.value==="shared"
        ?"與相鄰單元共用電源、字線與資料線接點。"
        :`${labels[focus.value]}各 ${focus.value==="core"?data.coreFins:data.accessFins} 鰭 · 每管等效寬 ${focus.value==="core"?data.coreWidth:data.accessWidth} nm`;
    const name="finfet-6t-"+data.profile;
    fileLink(by("layout-file"),name+"-layout.svg",layout,"image/svg+xml");
    fileLink(by("schematic-file"),name+"-schematic.svg",circuit,"image/svg+xml");
    const url=new URL(location.href);
    url.searchParams.set("cell",profile.value);
    url.searchParams.set("focus",focus.value);
    const project={...data,focus:focus.value,route:url.pathname+url.search,kind:"educational geometry"};
    fileLink(by("project"),name+".json",JSON.stringify(project,null,2)+"\n","application/json");
}

for(const control of [profile,focus]) control.addEventListener("change",()=>{
    const url=new URL(location.href);
    url.searchParams.set("cell",profile.value);
    url.searchParams.set("focus",focus.value);
    history.replaceState(history.state,"",url);
    render();
});

export function update(){
    const params=new URLSearchParams(location.search);
    profile.value=params.get("cell")==="performance"?"performance":"density";
    focus.value=Object.hasOwn(labels,params.get("focus"))?params.get("focus"):"core";
    profile.disabled=focus.disabled=false;
    render();
}
