import {fileLink} from "../a6/evidence.mjs";
import {device,transition,transitionFigure,sampleCsv} from "./model.mjs";

const root=document.querySelector("#mos-transition-workspace");
const field=key=>root.querySelector("#mos-transition-"+key);
const load=field("load"),direction=field("direction");
const show=value=>value.toFixed(2)+" ps";
function render(){
 const d=transition(Number(load.value),direction.value), stem="a4-mos-"+d.direction+"-"+d.load;
 const svg=transitionFigure(d);
 field("plot").innerHTML=svg;
 field("sat").textContent=show(d.sat);
 field("linear").textContent=show(d.linear);
 field("total").textContent=show(d.total);
 field("rc").textContent=show(d.rc);
 field("boundary").textContent="分區點 "+d.boundary.toFixed(2)+" V";
 fileLink(field("svg"),stem+".svg",svg,"image/svg+xml");
 fileLink(field("csv"),stem+".csv",sampleCsv(d),"text/csv");
 const url=new URL(location.href);
 url.searchParams.set("transitionLoad",load.value);
 url.searchParams.set("transitionDir",direction.value);
 fileLink(field("project"),stem+".json",JSON.stringify({route:url.pathname+url.search,load:d.load,direction:d.direction,device},null,2)+"\n","application/json");
}
function change(){
 const url=new URL(location.href);
 url.searchParams.set("transitionLoad",load.value);
 url.searchParams.set("transitionDir",direction.value);
 history.replaceState(null,"",url);
 render();
}
load.addEventListener("change",change);
direction.addEventListener("change",change);
export function update(){
 const q=new URL(location.href).searchParams;
 load.value=q.get("transitionLoad")==="80"?"80":"20";
 direction.value=q.get("transitionDir")==="rise"?"rise":"fall";
 render();
}
