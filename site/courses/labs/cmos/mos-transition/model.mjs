import {label,svg,wire} from "../../workspace/svg.mjs";

export const device={supply:1.8,threshold:.45,beta:110e-6/.18,resistance:1755};
const {supply,threshold,beta,resistance}=device;
const high=.9*supply, low=.1*supply, boundary=supply-threshold;
const linLog=u=>Math.log(u/(2*boundary-u));

export function transition(load,direction) {
 const c=load*1e-15, fall=direction==="fall";
 const physical=u=>fall?u:supply-u;
 const sat=2*c*(high-boundary)/(beta*boundary**2)*1e12;
 const linear=c/(beta*boundary)*(linLog(boundary)-linLog(low))*1e12;
 const total=sat+linear, rc=Math.log(9)*resistance*c*1e12;
 const values=Array.from({length:121},(_,i)=>i<=30?
  high+(boundary-high)*i/30:boundary+(low-boundary)*(i-30)/90);
 const samples=values.map(u=>({
  voltage:physical(u),
  mos:u>=boundary?2*c*(high-u)/(beta*boundary**2)*1e12:
   sat+c/(beta*boundary)*(linLog(boundary)-linLog(u))*1e12,
  rc:Math.log(high/u)*resistance*c*1e12
 }));
 return {load,direction,sat,linear,total,rc,boundary:physical(boundary),samples};
}

export function transitionFigure(d) {
 const width=410,height=204;
 const span=Math.ceil(Math.max(d.total,d.rc)/10)*10;
 const x=t=>52+335*t/span, y=v=>164-129*v/supply;
 const path=(series,start,end,color,attrs="")=>wire(d.samples.slice(start,end).map(({voltage,[series]:time},i)=>
  (i?"L":"M")+x(time).toFixed(2)+" "+y(voltage).toFixed(2)).join(" "),color,attrs);
 const muted="#849390",purple="#694683",green="#0b7569",orange="#a54e2d";
 const mid='text-anchor="middle"',end='text-anchor="end"';
 let body=label(12,17,"Output voltage (V)",'font-weight="700"')+wire("M52 35V164H387",muted);
 for(const v of [low,d.boundary,high]){
  body+=wire("M52 "+y(v)+"H387",muted,'stroke-dasharray="3 4"')+label(46,y(v)+4,v.toFixed(2),end);
 }
 for(let i=0;i<=4;i++){
  const t=span*i/4;
  body+=label(x(t),183,Number(t.toFixed(1)),mid);
 }
 body+=label(387,200,"Time since first crossing (ps)",end)+
  path("rc",0,121,purple,'stroke-dasharray="5 3"')+
  path("mos",0,31,orange)+path("mos",30,121,green)+
  '<circle cx="'+x(d.sat).toFixed(2)+'" cy="'+y(d.boundary).toFixed(2)+'" r="3.8" fill="#fcfaf5" stroke="'+orange+'" stroke-width="2"/>';
 return svg(width,height,"MOS and equivalent RC output transition at "+d.load+" fF. The marker separates saturation and linear regions.",body)+"\n";
}

export function sampleCsv(d) {
 return "v_out_v,t_mos_ps,t_rc_ps\n"+d.samples.map(s=>[s.voltage.toFixed(6),s.mos.toFixed(8),s.rc.toFixed(8)].join(",")).join("\n")+"\n";
}
