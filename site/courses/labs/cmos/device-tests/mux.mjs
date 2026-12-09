import {svg,label,wire} from "../../workspace/svg.mjs";
import {waveCsv} from "../a6/evidence.mjs";
const ink="#385451",colors=["#315e87","#954a1f","#7153a0","#087368"];
export const cases=["01","10"];
export function muxDeck(bits){
 if(!cases.includes(bits))throw Error("Unsupported data pair");
 return `CMOS 2:1 transmission-gate multiplexer
VDD VDD 0 1.8
VD0 D0 0 ${bits[0]==="1"?1.8:0}
VD1 D1 0 ${bits[1]==="1"?1.8:0}
VS S 0 PULSE(0 1.8 3n 80p 80p 5n 15n)
MNinv SB S 0 0 NDEV W=1u L=.18u
MPinv SB S VDD VDD PDEV W=2u L=.18u
MN0 Y SB D0 0 NDEV W=1u L=.18u
MP0 Y S D0 VDD PDEV W=2u L=.18u
MN1 Y S D1 0 NDEV W=1u L=.18u
MP1 Y SB D1 VDD PDEV W=2u L=.18u
CY Y 0 20f
.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)
.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)
.temp 25
.tran 5p 7n 0 5p
.save v(d0) v(d1) v(s) v(sb) v(y)
.end
`;
}
export function muxData(sim){
 const c=Object.fromEntries(sim.variableNames.map((key,i)=>[key.toLowerCase(),sim.data[i].values]));
 const x=c.time.map(t=>t*1e9),signals=["d0","d1","s","y"].map(k=>c["v("+k+")"]);
 if(signals.some(y=>y?.length!==x.length)||x.length<2)throw Error("Incomplete MUX waveform");
 return {x,signals,sb:c["v(sb)"]};
}
export function muxValues(data,t){
 const i=data.x.findIndex(x=>x>=t);
 if(i<1)throw Error("Sample unavailable");
 const k=(t-data.x[i-1])/(data.x[i]-data.x[i-1]);
 return data.signals.map(y=>y[i-1]+k*(y[i]-y[i-1]));
}
export function muxFigure({x,signals},t){
 const px=ns=>45+345*ns/7;
 const py=(v,row)=>48+row*42-24*v/1.8;
 let body=wire("M"+px(t)+" 15V179","#68817e",'stroke-dasharray="4 4"');
 for(const [row,ys] of signals.entries()){
  const base=py(0,row);
  body+=label(11,base-10,["D0","D1","S","Y"][row])+wire("M45 "+base+"H390",ink,'opacity=".22"');
  body+=wire(x.map((n,i)=>(i?"L":"M")+px(n).toFixed(2)+" "+py(ys[i],row).toFixed(2)).join(" "),colors[row]);
 }
 for(let i=0;i<=7;i++)body+=label(px(i),196,i,'text-anchor="middle"');
 body+=label(390,212,"時間 (ns)",'text-anchor="end"');
 return svg(410,218,"二選一多工器四條同軸波形，由上至下為 D0、D1、S、Y；虛線標示 "+t+" ns。",body)+"\n";
}
export function muxCsv(d){return waveCsv(d.x.map(t=>t*1000),[...d.signals.map((y,i)=>[["D0","D1","S","Y"][i],y]),["Sbar",d.sb]]);}
export function muxSchematic(helper){
 const {transistor,gateOffset}=helper;
 const mos=(x,y,type,id)=>'<g transform="rotate('+(type==="p"?-90:90)+' '+x+' '+y+')">'+transistor({x,y,type,id,on:true}).replace('class="mos-device"','class="mos-device" color="'+ink+'"')+'</g>';
 const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="2.5" fill="'+ink+'"/>';
 let body=label(22,24,"S")+wire("M37 20H62 M106 20H136",ink)
   +'<path d="M62 8 L62 32 L96 20 Z" fill="none" stroke="'+ink+'" stroke-width="2"/><circle cx="101" cy="20" r="5" fill="white" stroke="'+ink+'" stroke-width="2"/>'
   +label(144,24,"S̄")+label(193,24,"S̄ 是 S 的反相");
 for(const [row,cy] of [105,266].entries()){
  const top=cy-22,bottom=cy+22;
  body+=label(12,cy+5,"D"+row)+wire("M39 "+cy+"H64 M64 "+top+"V"+bottom+" M64 "+top+"H133 M64 "+bottom+"H133 M165 "+top+"H263V"+bottom+"H165",ink)
   +dot(64,cy)+dot(263,cy)+mos(149,top,"n","MN"+row)+mos(149,bottom,"p","MP"+row)
   +wire("M149 "+(top-gateOffset("n"))+"V"+(top-47)+" M149 "+(bottom+gateOffset("p"))+"V"+(bottom+62),ink)
   +label(161,top-43,row===0?"S̄":"S")+label(161,bottom+62,row===0?"S":"S̄")
   +wire("M263 "+cy+"H304",ink);
 }
 body+=wire("M304 105V266 M304 171H385 M340 171V190m-10 0h20m-20 6h20m-10 0v15m-9 0h18m-15 4h12m-9 4h6",ink)
  +dot(304,171)+dot(340,171)+label(390,175,"Y")+label(351,200,"20 fF");
 body+='<style>.mux-circuit .channel,.mux-circuit .gate-plate,.mux-circuit .gate-bubble{fill:none;stroke:#385451;stroke-width:2.3}</style>';
 return svg(420,363,"D0 與 D1 各經一個 NMOS 和 PMOS 並聯的傳輸閘接到 Y。D0 的 NMOS／PMOS 分別接 S̄／S，D1 反之。",body).replace("<svg ",'<svg class="mux-circuit" ')+"\n";
}
