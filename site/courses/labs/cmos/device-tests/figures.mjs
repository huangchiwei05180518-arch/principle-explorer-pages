import {svg,label,wire} from "../../workspace/svg.mjs";
import {waveCsv} from "../a6/evidence.mjs";

const mid='text-anchor="middle"',end='text-anchor="end"';
const ink="#385451",signal="#0b7164",accent="#a14c2a",gray="#657d83";
const upper=1.8;
const file=(mode,setting)=>mode==="vtc"?"vtc-"+setting+".cir":"pass-gate.cir";
export async function getDeck(mode,setting) {
 const r=await fetch(new URL(file(mode,setting),import.meta.url));
 if(!r.ok)throw Error("Missing measurement deck");
 return r.text();
}
const columns=sim=>Object.fromEntries(sim.variableNames.map((key,i)=>[key.toLowerCase(),sim.data[i].values]));
const lerp=(a,b,t)=>a+(b-a)*t;
function cross(x,y,criterion,start){
 for(let i=start;i<x.length-1;i++) {
  if(!Number.isFinite(criterion[i])||!Number.isFinite(criterion[i+1])||criterion[i]*criterion[i+1]>0||criterion[i]===criterion[i+1])continue;
  const t=-criterion[i]/(criterion[i+1]-criterion[i]);
  return {i,x:lerp(x[i],x[i+1],t),y:lerp(y[i],y[i+1],t)};
 }
 throw Error("Crossing unavailable");
}
export function vtcData(sim) {
 const c=columns(sim),x=c["v(a)"],y=c["v(y)"];
 const slope=x.map((_,i)=>i>0&&i<x.length-1?(y[i+1]-y[i-1])/(x[i+1]-x[i-1]):null);
 const target=slope.map(v=>v===null?NaN:v+1);
 const l=cross(x,y,target,1),h=cross(x,y,target,l.i+1),m=cross(x,y,x.map((a,i)=>y[i]-a),0);
 return {x,y,slope,l,h,m,nml:l.x-h.y,nmh:l.y-h.x};
}
export function passData(sim){
 const c=columns(sim);
 return {x:c.time.map(t=>t*1e9),d:c["v(d)"],n:c["v(yn)"],tg:c["v(yt)"]};
}
function at(xs,ys,x){
 const i=xs.findIndex(value=>value>=x);
 if(i<1)throw Error("Sample unavailable");
 return lerp(ys[i-1],ys[i],(x-xs[i-1])/(xs[i]-xs[i-1]));
}
export function passValues(d,t){return [d.n,d.tg].map(y=>at(d.x,y,t));}
const bounds={left:46,top:24,right:390,bottom:160};
function axes(max,title,ticks){
 const x=v=>bounds.left+(bounds.right-bounds.left)*v/max;
 const y=v=>bounds.bottom-(bounds.bottom-bounds.top)*v/upper;
 let body=wire("M46 24V160H390",ink)+label(12,15,"Y (V)");
 for(const v of [0,.9,1.8]){
  body+=wire("M46 "+y(v)+"H390",gray,'opacity=".4"')+label(39,y(v)+4,v,end);
 }
 for(const v of ticks)body+=label(x(v),180,v,mid);
 body+=label(390,200,title,end);
 const trace=(xs,ys,color,extras="")=>wire(xs.map((v,i)=>
  (i?"L":"M")+x(v).toFixed(2)+" "+y(ys[i]).toFixed(2)).join(" "),color,extras);
 const dot=(a,b,color)=>'<circle cx="'+x(a).toFixed(2)+'" cy="'+y(b).toFixed(2)+'" r="4" fill="'+color+'"/>';
 return {x,y,body,trace,dot};
}
export function vtcFigure(d) {
 const g=axes(1.8,"Input A (V)",[0,.45,.9,1.35,1.8]);
 const points=[d.l,d.h].map(({x,y})=>g.dot(x,y,accent)).join("");
 const body=g.body+g.trace([0,1.8],[0,1.8],gray,'stroke-dasharray="4 4"')+
  g.trace(d.x,d.y,signal)+points+g.dot(d.m.x,d.m.y,gray)+
  label(g.x(d.l.x)-8,g.y(d.l.y)+19,"VIL",end)+label(g.x(d.h.x)+9,g.y(d.h.y)-10,"VIH")+
  label(g.x(d.m.x)+12,g.y(d.m.y)-9,"VM");
 return svg(407,205,"DC transfer curve. Orange points show the two slopes of minus one; gray marks the switching point.",body)+"\n";
}
export function passFigure(d,t){
 const g=axes(7,"Time (ns)",[0,1,2,3,4,5,6,7]);
 const body=g.body+g.trace(d.x,d.d,gray,'stroke-dasharray="4 4"')+
  g.trace(d.x,d.n,accent)+g.trace(d.x,d.tg,signal)+
  wire("M"+g.x(t)+" 24V160",gray,'stroke-dasharray="3 4"')+
  g.dot(t,at(d.x,d.n,t),accent)+g.dot(t,at(d.x,d.tg,t),signal);
 return svg(407,205,"Input, NMOS pass and transmission gate voltage, with sampling marker at "+t+" ns.",body)+"\n";
}
export function dataCsv(mode,d){
 return mode==="vtc"?"A_V,Y_V,dY_dA\n"+d.x.map((x,i)=>[x,d.y[i],d.slope[i]??""].join(",")).join("\n")+"\n":
  waveCsv(d.x.map(t=>t*1000),[["D",d.d],["NMOS",d.n],["TG",d.tg]]);
}

export function passSchematic(){
 const {transistor,gateOffset}=window.CmosSchematic;
 const mos=(x,y,type,name)=>{
  const sym=transistor({x,y,type,id:name,on:true}).replace('class="mos-device"','class="mos-device" color="'+ink+'"');
  return '<g transform="rotate('+(type==='p'?-90:90)+' '+x+' '+y+')">'+sym+'</g>';
 };
 const ground=(x,y)=>wire("M"+(x-9)+" "+y+"h18m-15 4h12m-9 4h6",ink);
 const caps=(x,y)=>{
  return wire("M"+x+" "+y+"v13m-10 0h20m-20 6h20m-10 0v10",ink)
    +ground(x,y+29)+label(x+15,y+23,"20 fF");
 };
 const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.5" fill="'+ink+'"/>';
 let body=label(13,92,"D")+
  wire("M31 87H55V59H153 M55 87V148H106 M106 148V120H153 M106 148V174H153",ink)+dot(55,87)+dot(106,148);
 body+=mos(169,59,"n","MN1")+mos(169,120,"n","MN2")+mos(169,174,"p","MP2");
 body+=wire("M169 "+(59-gateOffset('n'))+"V12 M169 "+(120-gateOffset('n'))+"V72 M169 "+(174+gateOffset('p'))+"V237",ink);
 body+=label(184,21,"VDD")+label(184,80,"VDD")+label(184,237,"GND")+
  wire("M185 59H285 M185 120H228V174H185 M228 148H285",ink)+dot(261,59)+dot(228,148)+dot(261,148)+
  caps(261,59)+caps(261,148)+label(290,63,"Yₙ · NMOS")+label(290,153,"Yₜ · TG");
 body+='<style>.device-pass-circuit .channel,.device-pass-circuit .gate-plate,.device-pass-circuit .gate-bubble{fill:none;stroke:#385451;stroke-width:2.3}</style>';
 return svg(408,250,"Both test paths share input D. One uses a single NMOS. The other uses NMOS and PMOS in parallel with complementary fixed gate levels.",body).replace("<svg ",'<svg class="device-pass-circuit" ')+"\n";
}
