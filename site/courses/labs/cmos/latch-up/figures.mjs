import {label,svg,wire} from "../../workspace/svg.mjs";
import {cases} from "./model.mjs";

const ink="#385451", well="#674681", sub="#a45129", current="#087366";
const mid='text-anchor="middle"',end='text-anchor="end"',small='font-size="12"';
const dot=(x,y,color)=>'<circle cx="'+x+'" cy="'+y+'" r="2.8" fill="'+color+'"/>';

export function schematic(key) {
 const {rsub,recover}=cases[key];
 let body=label(219,17,recover?"VSUP (interrupted)":"VSUP 1.8 V")+
  wire("M200 12V27l-5 4 10 5 -10 5 10 5 -10 5 5 4V65 M99 65H304",ink)+
  label(216,48,"Rlimit 120 Ω",small)+label(89,69,"Rail",end)+dot(200,65,ink);
 body+=wire("M99 65V76l-5 4 10 5 -10 5 10 5 -10 5 5 4V119",well)+
  label(87,95,"Rwell 600 Ω",end+" "+small)+
  wire("M99 119H258 M99 119V157",well)+dot(99,119,well)+label(115,112,"Well");
 body+=wire("M304 65V90L274 110 M274 130L304 151",ink)+
  wire("M258 119H274 M274 103V137 M294 102L286 102L290 95",ink)+
  label(290,122,"PNP")+
  wire("M99 157L132 178 M132 198L99 219V250 M132 171V205 M132 188H151 M110 212l-9 6 3-10",ink)+
  label(151,203,"NPN");
 body+=wire("M151 188H359V201 M304 151V188",sub)+dot(304,188,sub)+label(214,181,"Substrate")+
  wire("M304 188V205l-5 4 10 5 -10 5 10 5 -10 5 5 4V250",sub)+
  label(289,227,"Rsub "+rsub+" Ω",end+" "+small)+
  '<circle cx="359" cy="216" r="15" fill="none" stroke="'+ink+'"/>'+
  wire("M359 250V231 M359 225V207m-4 5l4 -5l4 5 M99 250H359 M201 250V256m-10 0h20m-17 5h14m-10 5h6",ink)+
  label(359,180,"IIN",mid);
 return svg(414,277,"Cross-coupled parasitic PNP and NPN. Well connects to the NPN collector and PNP base. Substrate connects to the PNP collector and NPN base.",body)+"\n";
}

export function quantities(sim) {
 const columns=Object.fromEntries(sim.variableNames.map((name,i)=>[name.toLowerCase(),sim.data[i].values]));
 return columns.time.map((s,i)=>({
  t:s*1e9,rail:columns["v(rail)"][i],well:columns["v(well)"][i],sub:columns["v(sub)"][i],current:-columns["i(vsup)"][i]*1e3
 }));
}
export function at(rows,time,key) {
 const i=rows.findIndex(row=>row.t>=time);
 const [a,b]=[rows[i-1],rows[i]];
 return a[key]+(b[key]-a[key])*(time-a.t)/(b.t-a.t);
}

export function waveFigure(rows,key) {
 const x=t=>42+356*(t-1)/13, y=v=>82-v*29, yI=v=>147-v*5;
 const line=(k,color,yPos)=>wire(Array.from({length:521},(_,i)=>{
  const t=1+i/40;
  return (i?"L":"M")+x(t).toFixed(2)+" "+yPos(at(rows,t,k)).toFixed(2);
 }).join(" "),color);
 let body='<rect x="'+x(2).toFixed(2)+'" y="28" width="'+(x(3.08)-x(2)).toFixed(2)+'" height="119" fill="#e8dfd3"/>';
 if(cases[key].recover)body+='<rect x="'+x(8).toFixed(2)+'" y="28" width="'+(x(10.1)-x(8)).toFixed(2)+'" height="119" fill="#e2e5e4"/>';
 body+=label(12,16,"V (upper) · Supply current in mA (lower)")+
  wire("M42 28V82H398 M42 96V147H398",ink)+
  label(35,35,"1.8",end+" "+small)+label(35,85,"0",end+" "+small)+
  label(35,105,"10",end+" "+small)+label(35,149,"0",end+" "+small)+
  line("well",well,y)+line("sub",sub,y)+line("current",current,yI);
 for(const t of [2,4,6,8,10,12,14]){
  body+=label(x(t),164,t,mid+" "+small);
 }
 body+=label(403,181,"Time (ns)",end+" "+small)+
  label(401,15,"Pulse: 2–3 ns",end+" "+small);
 return svg(414,187,"Supply current and well/substrate voltages before and after the injection pulse.",body)+"\n";
}

export function csv(rows) {
 return "time_ns,v_rail_v,v_well_v,v_sub_v,i_supply_ma\n"+rows.map(row=>
  [row.t,row.rail,row.well,row.sub,row.current].map(v=>v.toFixed(9)).join(",")).join("\n")+"\n";
}
