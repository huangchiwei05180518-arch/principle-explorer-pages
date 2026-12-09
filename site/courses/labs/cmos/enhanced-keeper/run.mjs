import {runDeck} from "../spice-session.mjs";
import {fileLink} from "../a6/evidence.mjs";
import {variant,deck,check,csv} from "./model.mjs";
import {circuit,plot} from "./figure.mjs";
const q=id=>document.getElementById(id),url=new URL(location.href);
const net=deck(),diagram=circuit(window.CmosSchematic);
q("focus").value=variant(url.searchParams.get("case"));
q("schem").innerHTML=diagram;
fileLink(q("schem-out"),"a5-fig834-enhanced-keeper.svg",diagram,"image/svg+xml");
let result;
function draw(){
 const focus=q("focus").value;
 const v=plot(result,focus);q("wave").innerHTML=v;
 fileLink(q("wave-out"),"a5-fig834-enhanced-keeper-wave-"+focus+".svg",v,"image/svg+xml");
 q("status").textContent="兩種接法均再現保持、放電和重新預充；加粗 "+(focus==="series"?"串接版":"單顆版")+" 的波形。";
}
q("focus").onchange=()=>{
 url.searchParams.set("case",q("focus").value);history.replaceState(null,"",url);if(result)draw();
};
q("run").onclick=async()=>{
 q("run").disabled=true;q("status").textContent="正在執行 ngspice…";
 try{
  result=check(await runDeck(net));draw();
  const cells=result.samples.map(({ns,v})=>{
   const tr=document.createElement("tr");for(const x of [ns,...v.slice(0,6).map(n=>n.toFixed(3))]){
    const td=document.createElement("td");td.textContent=x;tr.append(td);
   }return tr;
  });
  q("samples").querySelector("tbody").replaceChildren(...cells);q("samples").hidden=false;
  fileLink(q("deck-out"),"a5-fig834-enhanced-keeper.cir",net);
  fileLink(q("csv-out"),"a5-fig834-enhanced-keeper.csv",csv(result),"text/csv");
 }catch(e){q("status").textContent="未完成："+e.message;}finally{q("run").disabled=false;}
};
q("run").click();
