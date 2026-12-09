import {fileLink} from "../a6/evidence.mjs";
import {runDeck} from "../spice-session.mjs";
import {netlist} from "./full-adder.mjs";
import {schematic} from "./schematic.mjs";

const root=document.querySelector("#b2-workspace");
const find=name=>root.querySelector("#b2-"+name);
const input=find("bits"),plot=find("plot"),status=find("status");
const views=[...root.querySelectorAll("[data-b2-view]")];
const links=["svg","deck","csv"].map(find);
let sequence=0,stage="carry";

function draw() {
  const bits=Array.from(input.value,Number);
  const image=schematic(stage,bits);
  plot.innerHTML=image;
  views.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.b2View===stage)));
  fileLink(links[0],"b2-"+stage+"-"+input.value+".svg",image,"image/svg+xml");
}
function reload() {
  draw();
  const version=++sequence,code=input.value,deck=netlist(Array.from(code,Number));
  fileLink(links[1],"b2-full-adder-"+code+".cir",deck);
  links[2].hidden=true;
  status.textContent="正在求解 DC 工作點…";
  return runDeck(deck).then(sim=>{
    if(root.hidden||version!==sequence)return;
    const measured=Object.fromEntries(sim.variableNames.map((key,i)=>[key,sim.data[i].values.at(-1)]));
    const nodes=["z","cout","sb","sum"];
    const values=nodes.map(n=>measured["v("+n+")"]);
    if(!values.every(Number.isFinite))throw Error("Incomplete operating point");
    status.textContent=["Z","Cout","S̅","S"].map((key,i)=>key+" "+values[i].toFixed(2)+" V").join(" · ");
    fileLink(links[2],"b2-full-adder-"+code+".csv",nodes.join(",")+"\n"+values.join(",")+"\n","text/csv");
  }).catch(()=>{
    if(!root.hidden&&version===sequence)status.textContent="DC 求解未完成，請重新選一次輸入。";
  });
}
function save() {
  const url=new URL(location.href);
  url.searchParams.set("b2Bits",input.value);
  url.searchParams.set("b2View",stage);
  history.replaceState(null,"",url);
}
input.addEventListener("change",()=>{save();reload();});
views.forEach(button=>button.addEventListener("click",()=>{
  stage=button.dataset.b2View;
  save();
  draw();
}));
export function update() {
  const q=new URL(location.href).searchParams;
  const value=q.get("b2Bits")??"101";
  input.value=/^[01]{3}$/.test(value)?value:"101";
  stage=q.get("b2View")==="sum"?"sum":"carry";
  return reload();
}
