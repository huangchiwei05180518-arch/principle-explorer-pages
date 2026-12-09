import {fileLink} from "../a6/evidence.mjs";
import {stages,implantFigure} from "./model.mjs";

const by=id=>document.getElementById("implant-"+id);
const control=by("step");

function render(updateRoute){
  const step=control.value,data=stages[step];
  const url=new URL(location.href);
  url.searchParams.set("step",step);
  if(updateRoute)history.replaceState(history.state,"",url);
  const svg=implantFigure(step);
  by("plot").innerHTML=svg;
  by("result").textContent=data.note;
  const name="implant-"+step;
  const evidence={route:url.pathname+url.search,kind:"ideal planar CMOS cross-section",step,...data};
  fileLink(by("svg"),name+".svg",svg,"image/svg+xml");
  fileLink(by("json"),name+".json",JSON.stringify(evidence,null,2)+"\n","application/json");
}
control.addEventListener("change",()=>render(true));
export function update(){
  const key=new URLSearchParams(location.search).get("step");
  control.value=Object.hasOwn(stages,key)?key:"n";
  control.disabled=false;
  render(false);
}
