import {runDeck} from "../spice-session.mjs";
import {fileLink} from "../a6/evidence.mjs";
import {getDeck,vtcData,passData,passValues,vtcFigure,passFigure,dataCsv,passSchematic} from "./figures.mjs";

import {muxDeck,muxData,muxValues,muxFigure,muxCsv,muxSchematic} from "./mux.mjs?v=tg-mux-1";

const root=document.getElementById("device-tests-workspace");
const field=key=>root.querySelector("#device-tests-"+key);
let rev=0,mode,values,source;
const decimal=v=>v.toFixed(4)+" V";
const project=()=>{
 const query=new URLSearchParams({experiment:mode});
 let settings;
 if(mode==="vtc"){settings={step:Number(field("step").value)};query.set("dcStep",String(settings.step));}
 else if(mode==="tg-mux"){
  settings={inputs:field("bits").value,s:Number(field("mux-select").value)};
  query.set("muxInputs",settings.inputs);query.set("muxS",String(settings.s));
 }else{settings={sample:Number(field("sample").value)};query.set("passAt",String(settings.sample));}
 return {route:"/principle-explorer-pages/courses/labs/cmos/?"+query,experiment:mode,...settings};
};
function readout(){
 if(!values)return;
 const p=project(),data=values;
 const muxAt=p.s===1?5:2;
 const graph=mode==="vtc"?vtcFigure(data):mode==="tg-mux"?muxFigure(data,muxAt):passFigure(data,p.sample);
 field("plot").innerHTML=graph;
 if(mode==="vtc"){
  for(const [key,value] of Object.entries({vil:data.l.x,vih:data.h.x,vol:data.h.y,voh:data.l.y,nml:data.nml,nmh:data.nmh,vm:data.m.x})){
   field(key).textContent=decimal(value);
  }
 }else if(mode==="tg-mux"){
  const [,,,_y]=muxValues(data,muxAt);
  field("mux-reading").textContent="S＝"+p.s+"，Y 選 D"+p.s+"；讀值 "+decimal(_y)+"。";
 }else{
  const [n,tg]=passValues(data,p.sample);
  field("nm").textContent=decimal(n);
  field("tg").textContent=decimal(tg);
 }
 if(mode!=="vtc"){
  const circuit=mode==="tg-mux"?muxSchematic(window.CmosSchematic):passSchematic();
  field("circuit").innerHTML=circuit;
  fileLink(field("circuit-file"),mode+"-circuit.svg",circuit,"image/svg+xml");
 }
 field("status").textContent=mode==="vtc"?data.x.length+" 點 · ngspice DC":"取樣 "+(mode==="tg-mux"?muxAt:p.sample)+" ns · ngspice 暫態";
 for(const [key,value,name,type] of [
  ["svg",graph,"graph.svg","image/svg+xml"],["csv",mode==="tg-mux"?muxCsv(data):dataCsv(mode,data),"samples.csv","text/csv"],
  ["deck",source,"model.cir","text/plain"],["json",JSON.stringify(p,null,2)+"\n","case.json","application/json"]
 ])fileLink(field(key),mode+"-"+name,value,type);
}
async function run(){
 const id=++rev, which=mode;
 values=undefined;
 field("status").textContent="正在執行 ngspice…";
 field("plot").textContent="";
 if(which==="tg-mux")field("mux-reading").textContent="等待求解。";
 for(const name of ["svg","csv","deck","json"])field(name).hidden=true;
 for(const name of ["vil","vih","vol","voh","nml","nmh","vm","nm","tg"])field(name).textContent="—";
 try{
  const deck=which==="tg-mux"?muxDeck(field("bits").value):await getDeck(which,field("step").value);
  const sim=await runDeck(deck);
  if(id!==rev||root.hidden)return;
  source=deck;
  values=which==="vtc"?vtcData(sim):which==="tg-mux"?muxData(sim):passData(sim);
  readout();
 }catch{
  if(id===rev&&!root.hidden)field("status").textContent="求解未完成，請重新執行。";
 }
}
function save(){
 history.replaceState(null,"",project().route);
}
field("step").addEventListener("change",()=>{save();run();});
field("bits").addEventListener("change",()=>{save();run();});
field("mux-select").addEventListener("change",()=>{save();readout();});
field("sample").addEventListener("change",()=>{save();readout();});
field("run").addEventListener("click",run);
export function update(){
 const q=new URL(location.href).searchParams;
 mode=["pass-gate","tg-mux"].includes(q.get("experiment"))?q.get("experiment"):"vtc";
 field("title").textContent=mode==="vtc"?"反相器 DC 掃描":mode==="tg-mux"?"2:1 傳輸閘多工器":"NMOS 與傳輸閘暫態";
 field("vtc").hidden=mode!=="vtc";
 field("pass").hidden=mode!=="pass-gate";
 field("vtc-key").hidden=mode!=="vtc";
 field("pass-key").hidden=mode!=="pass-gate";
 field("wiring").hidden=mode==="vtc";
 field("wiring").open=mode==="tg-mux";
 field("mux").hidden=mode!=="tg-mux";
 field("mux-key").hidden=mode!=="tg-mux";
 field("bits").value=q.get("muxInputs")==="10"?"10":"01";
 field("mux-select").value=q.get("muxS")==="1"?"1":"0";
 field("step").value=q.get("dcStep")==="0.001"?"0.001":"0.0005";
 field("sample").value=q.get("passAt")==="6"?"6":"3";
 return run();
}
