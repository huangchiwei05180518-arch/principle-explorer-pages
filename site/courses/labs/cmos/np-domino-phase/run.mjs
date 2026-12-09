import {runDeck} from "../spice-session.mjs";
import {fileLink} from "../a6/evidence.mjs";
import {deck,inspect} from "./np-core-model.mjs";
import {circuit,plot,raw} from "./figure.mjs";
const $=id=>document.getElementById(id),url=new URL(location.href);
const image=circuit(window.CmosSchematic);
$("circuit").innerHTML=image;
fileLink($("scheme"),"a5-846a-simplified.svg",image,"image/svg+xml");
const files=["net","svg","csv"],select=$("case");
select.value=url.searchParams.get("case")==="trigger"?"trigger":"hold";
async function run(){
 const mode=select.value,active=mode==="trigger",net=deck(active);
 for(const id of files)$(id).hidden=true;
 $("samples").hidden=true;$("wave").replaceChildren();
 select.disabled=$("run").disabled=true;
 $("status").textContent="正在執行 ngspice…";
 try{
  const data=inspect(await runDeck(net),active),figure=plot(data,active);
  $("wave").innerHTML=figure;
  $("samples").querySelector("tbody").replaceChildren(...data.samples.map(s=>{
   const tr=document.createElement("tr");
   for(const v of [s.ns,...s.nodes.map(n=>n.toFixed(3))]){
    const td=document.createElement("td");td.textContent=String(v);tr.append(td);
   }
   return tr;
  }));
  $("samples").hidden=false;
  $("status").textContent="已讀回 "+data.time.length+" 筆模擬取樣。";
  const name="a5-846a-"+mode;
  fileLink($("net"),name+".cir",net);fileLink($("svg"),name+".svg",figure,"image/svg+xml");fileLink($("csv"),name+".csv",raw(data),"text/csv");
 }catch(e){$("status").textContent="模擬未完成："+e.message;}
 finally{select.disabled=$("run").disabled=false;}
}
select.onchange=()=>{url.searchParams.set("case",select.value);history.replaceState(null,"",url);run();};
$("run").onclick=run;run();
