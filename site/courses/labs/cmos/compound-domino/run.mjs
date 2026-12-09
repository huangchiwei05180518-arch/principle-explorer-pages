import {runDeck} from "../spice-session.mjs";
import {fileLink} from "../a6/evidence.mjs";
import {cases,valid,deck,check,raw} from "./model.mjs";
import {circuit,plot} from "./figure.mjs";
const q=id=>document.getElementById(id),url=new URL(location.href),symbols=window.CmosSchematic;
const diagram=circuit(symbols);
q("circuit").innerHTML=diagram;
fileLink(q("circuit-export"),"a5-fig929-compound-domino.svg",diagram,"image/svg+xml");
for(const [key,c] of Object.entries(cases))q("case").add(new Option(c.label,key));
q("case").value=valid(url.searchParams.get("case"));
async function run(){
 const id=q("case").value, net=deck(id);
 q("case").disabled=q("run").disabled=true;
 q("status").textContent="正在執行 ngspice…";
 q("samples").hidden=true;q("wave").replaceChildren();
 for(const k of ["deck","plot","csv"])q(k+"-export").hidden=true;
 try{
  const result=check(await runDeck(net),id),figure=plot(result,id);
  q("wave").innerHTML=figure;
  q("samples").querySelector("tbody").replaceChildren(...result.samples.map(({ns,v})=>{
   const tr=document.createElement("tr");for(const x of [ns,...v.slice(0,4).map(n=>n.toFixed(3))]){
    const td=document.createElement("td");td.textContent=x;tr.append(td);
   }return tr;
  }));
  q("samples").hidden=false;q("status").textContent=cases[id].label;
  const name="a5-fig929-"+id;
  fileLink(q("deck-export"),name+".cir",net);
  fileLink(q("plot-export"),name+".svg",figure,"image/svg+xml");
  fileLink(q("csv-export"),name+".csv",raw(result),"text/csv");
 }catch(e){q("status").textContent="未完成："+e.message;}
 finally{q("case").disabled=q("run").disabled=false;}
}
q("case").onchange=()=>{url.searchParams.set("case",q("case").value);history.replaceState(null,"",url);run();};
q("run").onclick=run;
run();
