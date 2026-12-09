import {runDeck} from "../spice-session.mjs";
import {fileLink} from "../a6/evidence.mjs";
import {cases,netlist} from "./model.mjs";
import {at,csv,quantities,schematic,waveFigure} from "./figures.mjs";

const root=document.getElementById("latch-up-workspace");
const field=key=>root.querySelector("#latch-up-"+key);
const select=field("case");
let revision=0;
const asCurrent=value=>Math.abs(value)<0.005?"≈ 0 mA":value.toFixed(2)+" mA";

async function render() {
 const id=++revision,key=select.value,source=netlist(key),chart=schematic(key);
 const names=["circuit","wave","deck","csv","project"];
 for(const name of names)field(name+"-file").hidden=true;
 field("diagram").innerHTML=chart;
 field("plot").textContent="正在求解波形…";
 field("at6").textContent="—";
 field("at13").textContent="—";
 try {
  const rows=quantities(await runDeck(source));
  if(id!==revision||root.hidden)return;
  const wave=waveFigure(rows,key),stem="a3-latch-up-"+key;
  field("plot").innerHTML=wave;
  field("at6").textContent=asCurrent(at(rows,6,"current"));
  field("at13").textContent=asCurrent(at(rows,13,"current"));
  const route="/principle-explorer-pages/courses/labs/cmos/?experiment=latch-up&scrCase="+key;
  fileLink(field("circuit-file"),stem+"-circuit.svg",chart,"image/svg+xml");
  fileLink(field("wave-file"),stem+"-wave.svg",wave,"image/svg+xml");
  fileLink(field("deck-file"),stem+".cir",source);
  fileLink(field("csv-file"),stem+".csv",csv(rows),"text/csv");
  fileLink(field("project-file"),stem+".json",JSON.stringify({route,case:key,...cases[key]},null,2)+"\n","application/json");
 } catch {
  if(id===revision&&!root.hidden)field("plot").textContent="波形計算未完成，請重新選擇條件。";
 }
}
select.addEventListener("change",()=>{
 const url=new URL(location.href);
 url.searchParams.set("scrCase",select.value);
 history.replaceState(null,"",url);
 render();
});
export function update() {
 const key=new URL(location.href).searchParams.get("scrCase");
 select.value=Object.hasOwn(cases,key)?key:"open";
 return render();
}
