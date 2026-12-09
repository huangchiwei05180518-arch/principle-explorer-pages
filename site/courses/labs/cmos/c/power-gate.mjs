import {label,svg,wire} from "../../workspace/svg.mjs";

export const powerCases=[
  ["header-1k","PMOS 切 VDD · 1 kΩ"],["header-6k","PMOS 切 VDD · 6 kΩ"],
  ["footer-1k","NMOS 切地 · 1 kΩ"],["footer-6k","NMOS 切地 · 6 kΩ"],
];
const vdd=1.8, threshold=1.62;
const green="#087366",orange="#a24928",grid="#aabdb4";
const centered='text-anchor="middle"', bold='font-weight="700"';
const text=(x,y,value)=>label(x,y,value,centered);
const info=id=>({header:id.startsWith("header"),resistance:id.endsWith("6k")?6000:1000});

export function powerDeck(id){
  const {header,resistance}=info(id);
  const [upper,lower]=header?["virt","0"]:["vdd","virt"];
  return [
    "MTCMOS rail recovery "+id,"Vdd vdd 0 1.8",
    "Vactive active 0 PWL(0 1 0.499n 1 0.501n 0 6.499n 0 6.501n 1)",
    "Ssleep "+(header?"vdd virt":"virt 0")+" active 0 sleepmod",
    ".model sleepmod SW(Ron="+resistance+" Roff=1e12 Vt=0.5 Vh=0)",
    "Rcore "+upper+" "+lower+" 100k","Ccore "+upper+" "+lower+" 60f",
    "Ediff core 0 "+upper+" "+lower+" 1",
    ".save v(active) v(virt) v(core)",".tran 2p 8n 0 2p",".end",""
  ].join("\n");
}

export function predict(id){
  const {resistance}=info(id);
  const load=100000, c=60e-15;
  const final=vdd*load/(load+resistance);
  const start=final*Math.exp(-6/(load*c*1e9));
  const tau=load*resistance/(load+resistance)*c*1e9;
  return {final,start,tau,delay:tau*Math.log((final-start)/(final-threshold))};
}

function crossing(time,trace,target,minimum){
  for(let i=1;i<time.length;i++){
    if(time[i]<minimum||trace[i-1]>=target||trace[i]<target) continue;
    return time[i-1]+(time[i]-time[i-1])*(target-trace[i-1])/(trace[i]-trace[i-1]);
  }
  throw Error("Missing rising threshold");
}
export function powerMetrics(time, signals){
  const wake=crossing(time,signals["v(active)"],.5,6);
  const ready=crossing(time,signals["v(core)"],threshold,wake);
  return {wake,ready,delay:ready-wake};
}

export function powerSchematic(id){
  const {header,resistance}=info(id);
  const rail=header?"VDDV":"VSSV", type=header?"PMOS":"NMOS", control=header?"SLEEP":"¬SLEEP";
  const node=header?102:143, mosY=header?66:181;
  let body=label(16,17,"MTCMOS "+(header?"header":"footer"),bold)+text(116,31,"VDD")+
    text(116,233,"VSS")+wire("M99 38H133 M99 209H133 M104 216H128 M110 223H122");
  body+=header?wire("M116 38V47 M116 85V109 M116 142V209"):wire("M116 38V109 M116 142V162 M116 200V209");
  body+='<g transform="translate(116 '+mosY+')">'+
    wire("M0 -19V-11H-14V11H0V19 M-29 -14V14 M-63 0H"+(header?-40:-29))+
    (header?'<circle cx="-35" cy="0" r="5" fill="#faf6ec" stroke="#203940" stroke-width="2"/>':"")+"</g>";
  body+=text(36,mosY-9,control)+label(133,mosY+5,type)+
    '<rect x="75" y="109" width="82" height="33" fill="#edf4ef" stroke="#537d72"/>'+text(116,130,"Low-Vt logic")+
    wire("M116 "+node+"H174",green)+'<circle cx="116" cy="'+node+'" r="3" fill="'+green+'"/>'+label(180,node+5,rail,bold);
  body+=wire("M219 32V217",grid)+label(227,17,"RC equivalent",bold);
  const rY=header?61:178, top=header?101:56, bottom=header?192:144;
  body+=text(308,32,"VDD")+text(308,233,"VSS")+
    wire("M290 38H326 M290 209H326 M298 216H318 M302 223H314");
  body+=wire(header?"M308 38V52 M308 70V101 M308 192V209":"M308 38V56 M308 144V169 M308 187V209");
  body+=wire("M308 "+(rY+9)+"l10 -14",green)+
    '<circle cx="308" cy="'+(rY-9)+'" r="2" fill="'+green+'"/><circle cx="308" cy="'+(rY+9)+'" r="2" fill="'+green+'"/>'+label(324,rY+4,resistance/1000+" kΩ");
  body+=wire("M264 "+top+"H353 M264 "+bottom+"H353 M264 "+top+"V"+(top+17)+
    " l-5 4 10 8 -10 8 10 8 -5 4 V"+bottom+" M353 "+top+"V"+(top+33)+
    " m-9 0h18 m-18 7h18 m-9 0V"+bottom);
  body+=text(309,bottom-29,"100 kΩ")+text(309,bottom-8,"60 fF")+
    '<circle cx="308" cy="'+(header?top:bottom)+'" r="3" fill="'+green+'"/>';
  return svg(400,240,type+" sleep transistor on the "+(header?"supply":"ground")+" rail and its RC equivalent. Virtual rail "+rail+".",body);
}

export function powerWaveform(time,signals,id){
  const metrics=powerMetrics(time,signals);
  const start=6.35,end=7.8;
  const x=t=>44+(t-start)/(end-start)*341;
  const y=v=>141-v/1.8*110;
  let body=text(17,19,"V")+label(380,170,"ns");
  for(const voltage of [0,.9,1.8]){
    body+=wire("M44 "+y(voltage)+"H385",grid)+text(19,y(voltage)+4,voltage.toFixed(1));
  }
  body+=wire("M44 "+y(threshold)+"H385",grid,'stroke-dasharray="4 3"')+label(309,y(threshold)+14,"1.62 V");
  for(const t of [6.4,6.8,7.2,7.6])body+=text(x(t),160,t.toFixed(1));
  body+=wire("M"+x(metrics.wake)+" 24V141",grid,'stroke-dasharray="4 3"')+label(x(metrics.wake)+6,22,"Wake");
  const header=info(id).header;
  const traces=header?[["v(core)",green,""]]:[["v(core)",green,""],["v(virt)",orange,'stroke-dasharray="5 3"']];
  for(const [key,color,dash] of traces){
    let path="";
    for(let i=0;i<time.length;i++){
      if(time[i]<start||time[i]>end)continue;
      path+=(path?"L":"M")+x(time[i]).toFixed(2)+" "+y(signals[key][i]).toFixed(2);
    }
    body+=wire(path,color,dash+' style="stroke-width:2.5"');
  }
  body+='<circle cx="'+x(metrics.ready)+'" cy="'+y(threshold)+'" r="4" fill="'+green+'"/>';
  body+=label(45,183,header?"V(core) = VDDV":"V(core)",'fill="'+green+'" '+bold);
  if(!header)body+=label(140,183,"– – VSSV",'fill="'+orange+'"');
  return svg(400,194,"Core voltage and virtual rail around the wake command. Measured time to 1.62 volts: "+(metrics.delay*1000).toFixed(1)+" ps.",body);
}
