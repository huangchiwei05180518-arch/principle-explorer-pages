import {label,svg,wire} from "../../workspace/svg.mjs";

export const resetCases=[
  ["reset-high","非同步重設 · 時鐘高"],["reset-low","非同步重設 · 時鐘低"],
  ["slave-only","只清從級 · 時鐘高"],["sync-high","同步重設 · 時鐘高"],
  ["enable-mux","致能 MUX · 保持再更新"],
];
const definition=`Vdd vdd 0 1.8
.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.temp 25
.subckt inv in out vdd
Mp out in vdd vdd PDEV W=2u L=.18u
Mn out in 0 0 NDEV W=1u L=.18u
.ends inv
.subckt tg a b en enb vdd
Mn a en b 0 NDEV W=1u L=.18u
Mp a enb b vdd PDEV W=2u L=.18u
.ends tg
.subckt latch d q en enb r rb vdd
Bie ie 0 V=V(en)*V(rb)/V(vdd)
Bieb ieb 0 V=V(vdd)-(V(vdd)-V(enb))*V(rb)/V(vdd)
Bfe fe 0 V=V(enb)*V(rb)/V(vdd)
Bfeb feb 0 V=V(vdd)-(V(vdd)-V(en))*V(rb)/V(vdd)
Xin d x ie ieb vdd tg
Xi1 x xb vdd inv
Xi2 xb loop vdd inv
Xfb loop x fe feb vdd tg
Mclear x r 0 0 NDEV W=2u L=.18u
Xi3 xb q vdd inv
Cx x 0 3f
Cxb xb 0 3f
Cloop loop 0 3f
Cq q 0 10f
.ends latch
`;
function pwl(node,initial,transitions){
  let value=initial;
  const points=["0 "+(initial*1.8)];
  for(const t of transitions){
    points.push((t-.01).toFixed(3)+"n "+(value*1.8));
    value=1-value;
    points.push((t+.01).toFixed(3)+"n "+(value*1.8));
  }
  return "V"+node+" "+node+" 0 PWL("+points.join(" ")+")";
}
const info=id=>({enable:id==="enable-mux",sync:id==="sync-high",low:id==="reset-low",onlySlave:id==="slave-only"});
export function resetDeck(id){
  const {enable,sync,low,onlySlave}=info(id);
  const pulse=low?[3,3.3]:[2,2.4];
  const mainReset=enable||sync||onlySlave?"0 vdd":"ctl ctlb";
  const slaveReset=enable||sync?"0 vdd":"ctl ctlb";
  const stimulus=[pwl("d",0,enable?[.65,2.95]:[.65]),pwl("clk",0,[1.2,2.8,3.6,4.8,5.6]),
    pwl("m",1,[1.18,2.84,3.58,4.84,5.58]),pwl("mb",0,[1.18,2.84,3.58,4.84,5.58]),
    pwl("s",1,[.38,1.22,2.82,3.62,4.82,5.62]),pwl("sb",0,[.38,1.22,2.82,3.62,4.82,5.62]),
    pwl("ctl",Number(enable),enable?[2.75,5.0]:pulse),pwl("ctlb",Number(!enable),enable?[2.75,5.0]:pulse)];
  const mux=enable?["Xd d dm ctl ctlb vdd tg","Xq q dm ctlb ctl vdd tg","Cdm dm 0 3f"]:
    sync?["Xd d dm ctlb ctl vdd tg","Xz 0 dm ctl ctlb vdd tg","Cdm dm 0 3f"]:[];
  return ["A6 DFF control "+id,definition,...stimulus,...mux,
    "Xm "+(enable||sync?"dm":"d")+" qm m mb "+mainReset+" vdd latch",
    "Xs qm q s sb "+slaveReset+" vdd latch",
    ".save v(d) v(clk) v(ctl) v(qm) v(q)",".tran 1p 6.4n 0 1p",".end",""].join("\n");
}
const green="#087366", gray="#aabdb4", purple="#71538b",orange="#a24928";
const centered='text-anchor="middle"',bold='font-weight="700"';
const text=(x,y,value)=>label(x,y,value,centered);
const block=(x,y,w,h,name)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#edf4ef" stroke="#789388"/>'+text(x+w/2,y+h/2+5,name);

export function resetCircuit(id){
  const d=info(id);
  let body=label(12,18,d.enable?"Enable with data feedback":d.sync?"Synchronous reset":d.onlySlave?"Reset only the slave":"Asynchronous reset on both latches",bold);
  const subs=d.enable||d.sync;
  const dBus=subs?121:58;
  body+=label(22,95,"D")+wire("M38 90H"+(subs?55:dBus),green);
  if(subs){
    body+=block(55,72,49,42,"MUX")+wire("M104 90H121",green)+text(47,84,d.enable?"1":"0")+text(47,101,d.enable?"0":"1")+
      label(56,151,d.enable?"EN":"RST", 'fill="'+purple+'"')+wire("M80 114V136",purple);
    if(d.enable)body+=wire("M369 90V168H45V104H55",green)+'<circle cx="369" cy="90" r="2.7" fill="'+green+'"/>';
    else body+=label(22,109,"0")+wire("M37 104H55",green);
  }
  body+=wire("M"+dBus+" 90H133 M209 90H255 M331 90H381",green)+
    block(133,71,76,38,"Master")+block(255,71,76,38,"Slave")+
    label(221,82,"QM")+label(382,95,"Q",bold);
  body+=text(171,49,"CLK low")+text(293,49,"CLK high")+
    wire("M171 54V71 M293 54V71",gray);
  if(!subs){
    body+=label(30,144,"RST", 'fill="'+purple+'"')+wire("M63 139H293V109",purple);
    if(!d.onlySlave)body+=wire("M171 139V109",purple)+'<circle cx="171" cy="139" r="2.5" fill="'+purple+'"/>';
    body+=text(314,126,"CLR")+(d.onlySlave?"":text(192,126,"CLR"));
  }
  return svg(400,182,"Static master slave D flip-flop. "+(d.enable?"Data mux selects input or feeds back Q.":d.sync?"Reset selects zero before the master.":d.onlySlave?"Reset clears the slave only.":"Reset clears both latch states."),body);
}

export function resetReadout(time,signals,id){
  const d=info(id);
  const marks=d.enable?[3.95,5.95]:d.low?[3.16,3.48]:[2.22,2.65];
  const labels=d.enable?["停用時 Q","重新致能後 Q"]:["重設期間 Q","放開後 Q"];
  return marks.map((at,i)=>{
    const index=time.findIndex(t=>t>=at);
    return [labels[i],Math.max(0,signals["v(q)"][index]).toFixed(2)+" V"];
  });
}
export function resetWaveform(time,signals,id){
  const d=info(id),end=d.enable?6.3:d.low?3.55:2.78;
  const x=t=>50+(t-.52)/(end-.52)*334;
  let body=label(385,17,"Time (ns)",'text-anchor="end"');
  for(const t of (d.enable?[1,2,3,4,5,6]:d.low?[1,1.5,2,2.5,3,3.5]:[1,1.5,2,2.5])){
    body+=wire("M"+x(t)+" 25V176",gray,'stroke-dasharray="2 4"')+text(x(t),197,t.toFixed(1));
  }
  for(const [i,[key,name]] of [["v(clk)","CLK"],["v(ctl)",d.enable?"EN":"RST"],["v(d)","D"],["v(qm)","QM"],["v(q)","Q"]].entries()){
    const baseline=49+i*30;
    const y=v=>baseline-Math.min(1.8,Math.max(0,v))/1.8*14;
    let path="";
    for(let k=0;k<time.length;k+=3){
      const t=time[k];
      if(t<.52||t>end)continue;
      path+=(path?"L":"M")+x(t).toFixed(2)+" "+y(signals[key][k]).toFixed(2);
    }
    body+=label(10,baseline-3,name,i===4?bold:"")+wire(path,i===1?purple:i===4?orange:green,'style="stroke-width:2.1"');
  }
  return svg(400,205,"SPICE waveforms for the master slave flip-flop control case. Read CLK, "+(d.enable?"EN":"RST")+", D, QM and Q together.",body);
}
