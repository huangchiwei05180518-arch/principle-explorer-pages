import {ringSchematic} from "./a8ring/schematic.mjs";
import {senseSchematic} from "./b9/schematic.mjs";
import {sramSchematic} from "./b4/schematic.mjs";
import {resetCircuit} from "./c/dff-control.mjs";
import {powerSchematic} from "./c/power-gate.mjs";
import {wiredExperiment} from "./wired-experiments.mjs";

const picker = document.getElementById("experiment");
const main = picker.closest("main");
const groups = {vtc:"device-tests","pass-gate":"device-tests","tg-mux":"device-tests","latch-up":"latch-up","mos-transition":"mos-transition",coupling:"a4",sizing:"a4",pseudo:"a5",sharing:"a5",domino:"a5",latch:"latch","latch-budget":"borrow",dff:"a6","dff-control":"c",sram:"b4","sram-8t":"b8","sram-sense":"b9","full-adder":"b2",guard:"guard",implant:"implant",finfet:"a8","finfet-ring":"a8ring","finfet-sram":"a8sram",dvfs:"c","level-shifter":"c","power-gate":"c"};
const pane = id => document.getElementById(id);
const diagram = pane("experiment-diagram");
const loaded = {};
let revision = 0;
const zoom = pane("b8-zoom");
function setCircuitZoom(expanded) {
  zoom.setAttribute("aria-pressed",String(expanded));
  zoom.textContent=expanded?"縮回":"放大";
  diagram.classList.toggle("sram-circuit-zoom",expanded);
  if(expanded)diagram.setAttribute("tabindex","0");
  else diagram.removeAttribute("tabindex");
}
zoom.addEventListener("click",()=>setCircuitZoom(zoom.getAttribute("aria-pressed")!=="true"));

function current() {
  const value = new URL(location.href).searchParams.get("experiment");
  return Object.hasOwn(groups,value) ? value : "builder";
}

function layout() {
  const version = ++revision;
  const group = groups[picker.value];
  main.dataset.labMode = group || "builder";
  main.dataset.experiment = picker.value;
  main.querySelector('.comparison-picker [aria-controls="waveView"]').textContent=group==="a8sram"?"俯視":group==="b2"?"全加器":"波形";
  if(group!=="b8"&&group!=="b9"&&group!=="a8ring"&&group!=="a8sram")setCircuitZoom(false);
  pane("base-wave").hidden = Boolean(group);
  pane("base-circuit").hidden = Boolean(group);
  pane("experiment-circuit").hidden = !group || group==="a8" || group==="borrow" || group==="guard" || group==="implant" || group==="b2" || group==="mos-transition" || group==="latch-up" || group==="device-tests";
  pane("c-power-resources").hidden = !["power-gate","dff-control"].includes(picker.value);
  pane("a6-resources").hidden = group !== "a6";
  pane("b4-resources").hidden = group !== "b4";
  pane("b8-resources").hidden = group !== "b8";
  pane("b9-resources").hidden = group !== "b9";
  pane("waveView").setAttribute("aria-labelledby",group ? group+"-experiment-title" : "sim-title");
  for(const item of ["a4","a5","a6","a8","a8ring","a8sram","b2","b4","b8","b9","borrow","c","guard","implant","latch","mos-transition","latch-up","device-tests"]) pane(item+"-workspace").hidden = item!==group;
  main.dispatchEvent(new Event("lab-layout"));
  if(!group) return;
  diagram.textContent = "正在載入電路";
  loaded[group] ||= import("./"+group+"/"+group+".mjs"+(group==="device-tests"?"?v=tg-mux-1":group==="a5"?"?v=pseudo-effort-1":""));
  loaded[group].then(lab=>{
    if(version===revision) lab.update();
  }).catch(()=>{
    if(version===revision) diagram.textContent = "實驗載入失敗，請重新整理後再試。";
  });
}

picker.value = current();
picker.addEventListener("change",()=>{
  const url=new URL(location.href);
  if(picker.value==="builder") url.searchParams.delete("experiment");
  else url.searchParams.set("experiment",picker.value);
  if(picker.value!=="dff"){
    url.searchParams.delete("timing");
    url.searchParams.delete("offset");
  }
  if(picker.value!=="sram"){
    for(const key of ["operation","wa","pulse","snmView","compare"])url.searchParams.delete(key);
  }
  if(picker.value!=="full-adder") for(const key of ["b2Bits","b2View"])url.searchParams.delete(key);
  url.searchParams.delete("condition");
  url.searchParams.delete("a5Case");
  if(picker.value!=="sram-8t") url.searchParams.delete("readCase");
  if(picker.value!=="sram-sense")for(const key of ["senseBit","senseCase"])url.searchParams.delete(key);
  if(picker.value!=="finfet")url.searchParams.delete("fins");
  if(picker.value!=="finfet-ring")url.searchParams.delete("fanout");
  if(picker.value!=="finfet-sram") for(const key of ["cell","focus"])url.searchParams.delete(key);
  if(picker.value!=="latch-budget") for(const key of ["phaseGap","slowPath","fastPath"])url.searchParams.delete(key);
  if(picker.value!=="guard")url.searchParams.delete("ring");
  if(picker.value!=="implant")url.searchParams.delete("step");
  if(picker.value!=="mos-transition") for(const key of ["transitionLoad","transitionDir"])url.searchParams.delete(key);
  if(picker.value!=="latch-up")url.searchParams.delete("scrCase");
  if(picker.value!=="vtc")url.searchParams.delete("dcStep");
  if(picker.value!=="pass-gate")url.searchParams.delete("passAt");
  if(picker.value!=="tg-mux")for(const key of ["muxInputs","muxS"])url.searchParams.delete(key);
  history.pushState(null,"",url);
  layout();
});
window.addEventListener("popstate",()=>{
  picker.value=current();
  layout();
});

const text=(x,y,value)=>`<text x="${x}" y="${y}" text-anchor="middle">${value}</text>`;
const wire=d=>`<path class="wire" d="${d}"/>`;
const safe=token=>/^[A-Za-z0-9._+-]+$/.test(token||"") ? token : "";

function renderDeck(deck) {
  const control=deck.match(/^A6 DFF control (reset-high|reset-low|slave-only|sync-high|enable-mux)$/m);
  if(control){
    diagram.innerHTML=resetCircuit(control[1]);
    return;
  }
  const power = deck.match(/^MTCMOS rail recovery ((?:header|footer)-(?:1k|6k))$/m);
  if (power) {
    diagram.innerHTML=powerSchematic(power[1]);
    return;
  }
  if(deck.startsWith("Three-stage teaching ring ")){
    diagram.innerHTML=ringSchematic(deck);
    return;
  }
  if(deck.startsWith("SRAM sense ")){
    diagram.innerHTML=senseSchematic(deck);
    return;
  }
  if(deck.startsWith("6T SRAM ") || deck.startsWith("8T SRAM ")){
    diagram.innerHTML = sramSchematic(deck);
    return;
  }
  if(deck.startsWith("latch-hold")){
    const image=document.createElement("img");
    image.src=new URL("./latch/static-tg-latch.svg",import.meta.url);
    image.width=246;
    image.height=170;
    image.alt="單級傳輸閘鎖存器，資料傳輸閘與回授傳輸閘受互補致能控制。";
    diagram.replaceChildren(image);
    return;
  }
  if(deck.startsWith("Static master slave DFF timing test") || deck.startsWith("latch-pair-")){
    const image=document.createElement("img");
    image.src=new URL("./a6/dff-schematic.svg",import.meta.url);
    image.width=420;
    image.height=174;
    image.alt="D 經兩級傳輸閘鎖存器接到 Q，每一級都有獨立的反相器回授和輸出緩衝。";
    diagram.replaceChildren(image);
    return;
  }
  if(deck.startsWith("Coupled interconnect:")){
    diagram.innerHTML='<svg viewBox="0 0 340 192" role="img" aria-label="輸入 A 經二千歐姆接到 Y，Y 對地二十飛法，與鄰線 N 耦合十飛法">'+
      text(28,67,"A")+wire("M44 61h25l8-11 10 22 10-22 10 22 10-22 8 11h156")+
      text(103,39,"2 kΩ")+text(300,67,"Y")+wire("M142 61v64m-12 0h24m-24 10h24m-12 0v23m-13 0h26m-9 7h18m-5 6h8")+
      text(94,135,"20 fF")+wire("M237 61v28m-12 0h24m-24 10h24m-12 0v59h44")+
      text(282,100,"10 fF")+text(300,164,"N")+
      '<circle cx="142" cy="61" r="4"/><circle cx="237" cy="61" r="4"/></svg>';
    return;
  }
  if(deck.startsWith("Pseudo-NMOS inverter")){
    const mos=window.CmosSchematic;
    const width=safe(deck.match(/^Mload .*? W=([^ ]+)/m)?.[1])||"";
    diagram.innerHTML='<svg viewBox="0 0 330 242" role="img" aria-label="上拉 PMOS 閘極接地，下拉 NMOS 閘極接輸入 A，汲極相連為輸出 Y">'+
      text(176,20,"VDD")+wire("M176 29v28 M158 29h36 M176 89v64 M176 185v24m-13 0h26m-9 7h18m-5 6h8")+
      wire("M176 121H263 M124 73H89v19m-13 0h26m-9 7h18m-5 6h8 M138 169H77")+
      mos.transistor({type:"p",id:"Mload",x:176,y:73})+mos.transistor({type:"n",id:"Mdrive",x:176,y:169})+
      text(220,80,"PMOS "+width)+text(216,176,"NMOS 1u")+text(65,175,"A")+text(280,127,"Y")+
      '<circle cx="176" cy="121" r="4"/></svg>';
    return;
  }
  const wired = wiredExperiment(deck);
  if (wired) {
    diagram.innerHTML = '<div class="wired-scroll" tabindex="0" aria-label="完整接線圖，可左右捲動">'+wired+'</div>';
  } else {
    diagram.textContent = "目前的網表沒有對應接線圖。";
  }
}

main.addEventListener("lab-deck",event=>{
  if (event.target.hidden) return;
  if(event.detail?.kind==="pseudo-effort"){diagram.innerHTML=event.detail.svg;return;}
  if (event.detail) renderDeck(event.detail);
  else diagram.textContent = "正在載入電路";
});
layout();
