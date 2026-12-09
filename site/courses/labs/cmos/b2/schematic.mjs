import {label,svg,wire} from "../../workspace/svg.mjs";
import {logic,stages} from "./full-adder.mjs";

const active="#0c7163", quiet="#718481";
const bold='font-weight="bold"';
const center='text-anchor="middle"';
const names={a:"A",b:"B",cin:"Cin",z:"Z",sb:"S̅",cout:"Cout",sum:"S"};
const dot=(x,y,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="2.3" fill="'+fill+'"/>';
const isLeaf=part=>typeof part==="string";
function width(part) {
  if(isLeaf(part)) return 1;
  const widths=part.parts.map(width);
  return part.kind==="series"?Math.max(...widths):widths.reduce((a,b)=>a+b,0);
}
function depth(part) {
  if(isLeaf(part)) return 24;
  const depths=part.parts.map(depth);
  return (part.kind==="series"?depths.reduce((a,b)=>a+b,0):Math.max(...depths))+14;
}
function conducts(part,type,v) {
  if(isLeaf(part)) return v[part]===(type==="n"?1:0);
  return part.kind==="series"?part.parts.every(p=>conducts(p,type,v)):part.parts.some(p=>conducts(p,type,v));
}
function mos(gate,type,x,y,top,bottom,color) {
  const bubble=type==="p"?'<circle cx="'+(x-19)+'" cy="'+y+'" r="3" fill="#fcfaf5" stroke="'+color+'"/>':"";
  return wire("M"+x+" "+top+"V"+(y-7)+"h-7v14h7V"+bottom,color)+
    wire("M"+(x-16)+" "+(y-6)+"v12 M"+(x-26)+" "+y+"h"+(type==="p"?4:10),color)+bubble+
    label(x-28,y+4,names[gate],'text-anchor="end" font-size="12"');
}
function tree(part,type,left,top,span,height,v,connected=true) {
  const on=connected&&conducts(part,type,v);
  const x=left+span/2,bottom=top+height,color=on?active:quiet;
  if(isLeaf(part)) return mos(part,type,x,top+height/2,top,bottom,color);
  if(part.kind==="series"){
    const parts=part.parts.map(p=>[p,depth(p)]);
    const total=parts.reduce((n,[,d])=>n+d,0);
    let y=top;
    return parts.map(([p,d])=>{
      const h=height*d/total, segment=tree(p,type,left,y,span,h,v,on);
      y+=h;
      return segment;
    }).join("");
  }
  const taps=[],total=width(part);
  let l=left;
  const branchTop=top+8,branchBottom=bottom-8;
  const branches=part.parts.map(p=>{
    const w=span*width(p)/total;
    taps.push(l+w/2);
    const branch=tree(p,type,l,branchTop,w,branchBottom-branchTop,v,on);
    l+=w;
    return branch;
  }).join("");
  const first=Math.min(x,...taps),last=Math.max(x,...taps);
  return wire("M"+x+" "+top+"V"+branchTop+" M"+first+" "+branchTop+"H"+last+
    " M"+first+" "+branchBottom+"H"+last+" M"+x+" "+branchBottom+"V"+bottom,color)+branches+
    [x,...taps].map(t=>dot(t,branchTop,color)+dot(t,branchBottom,color)).join("");
}

export function schematic(id,bits) {
  const stage=stages[id];
  const v=logic(bits);
  const extra=id==="sum"?54:0;
  const middle=141+extra, bottom=243+extra, root=137;
  const heading=id==="carry"?"Carry network":"Sum network";
  const source=id==="carry"?"Z also drives the sum network":"Z = "+v.z+" from the carry network";
  const color=active;
  let body=label(13,18,heading,bold)+label(285,18,"A B Cin = "+bits.join(" "),center);
  body+=wire("M125 34H149 M137 34V44 M137 "+bottom+"v14 M125 "+(257+extra)+"h24 M129 "+(262+extra)+"h16 M134 "+(267+extra)+"h6",quiet);
  body+=label(117,39,"VDD",'text-anchor="end"')+label(117,264+extra,"GND",'text-anchor="end"');
  body+=tree(stage.up,"p",25,44,224,middle-44,v)+tree(stage.down,"n",25,middle,224,bottom-middle,v);
  body+=wire("M"+root+" "+middle+"H258 M285 "+middle+"H315",color)+dot(root,middle,color);
  body+='<g transform="translate(0 '+extra+')"><path d="M258 130L279 141L258 152Z" fill="#fcfaf5" stroke="'+color+'"/><circle cx="282" cy="141" r="3" fill="#fcfaf5" stroke="'+color+'"/></g>';
  body+=label(235,middle-8,names[stage.node],bold)+label(319,middle+4,names[stage.output]+" = "+v[stage.output],bold);
  body+=label(13,289+extra,source)+label(13,310+extra,"Highlighted: conducting path to a supply rail");
  return svg(390,324+extra,heading+" for "+bits.join("")+". "+source+".",body)+"\n";
}
