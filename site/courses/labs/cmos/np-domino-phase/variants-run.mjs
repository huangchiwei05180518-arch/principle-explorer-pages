import {runDeck} from "../spice-session.mjs";
import {fileLink} from "../a6/evidence.mjs";
import {exampleB,branchesC} from "./variant-figures.mjs";
import {deckVariant,sampleVariant} from "./exact-variants.mjs";
const q=id=>document.getElementById(id), select=q("variant"),url=new URL(location.href);
const modes=["B00","B01","B10","B11","C-hold","C-trigger"];
const given=url.searchParams.get("variant");select.value=modes.includes(given)?given:"B11";
async function load(){
 const mode=select.value,isB=mode[0]==="B",deck=deckVariant(mode),stem="a5-846-"+mode;
 select.disabled=q("repeat").disabled=true;
 q("readings").hidden=q("deckExport").hidden=q("sampleExport").hidden=true;
 q("variantStatus").textContent="正在模擬…";
 const draw=isB?exampleB(window.CmosSchematic):branchesC();
 q("circuit").innerHTML=draw;fileLink(q("figureExport"),stem+".svg",draw,"image/svg+xml");
 try{
  const rows=sampleVariant(await runDeck(deck),mode), names=isB?["Y"]:["X1","X2","X3","反相 X1","反相 X2"];
  const cols=["時間",...names], values=rows.map(a=>[a.ns,...a.vs.map(v=>v.toFixed(3))]);
  q("readings").querySelector("thead").innerHTML="<tr>"+cols.map(v=>"<th>"+v+"</th>").join("")+"</tr>";
  q("readings").querySelector("tbody").innerHTML=values.map(row=>"<tr>"+row.map(v=>"<td>"+v+"</td>").join("")+"</tr>").join("");
  q("readings").hidden=false;
  q("variantStatus").textContent=isB?"Y 預放電後，在評估時段依 A、B 決定是否充高。":"直接分支與反相分支的電壓分開列。";
  fileLink(q("deckExport"),stem+".cir",deck);
  fileLink(q("sampleExport"),stem+".csv",[["time_ns",...(isB?["y_V"]:["x1_V","x2_V","x3_V","xn1_V","xn2_V"])],...values].map(row=>row.join(",")).join("\n")+"\n","text/csv");
 }catch(e){q("variantStatus").textContent="模擬未完成："+e.message;}
 finally{select.disabled=q("repeat").disabled=false;}
}
select.onchange=()=>{url.searchParams.set('variant',select.value);history.replaceState(null,"",url);load();};
q("repeat").onclick=load;load();
