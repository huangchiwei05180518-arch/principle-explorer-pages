import {label,svg,wire} from "./svg.mjs";
import {bit} from "./u7-model.mjs";

const carryInk="#087366",modeInk="#59447b",signalInk="#415b54";
const mid='text-anchor="middle"', tiny='font-size="12"';
const dot=(x,y,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="2.6" fill="'+fill+'"/>';
const box=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#f3f5ef" stroke="'+signalInk+'"/>';
const carryLabels=["C₀","C₁","C₂","C₃","C₄"];
const subs=["₀","₁","₂","₃"];

export function addSubSchematic(data) {
  const sub=Number(data.subtract);
  let body=label(12,17,"Four-bit adder/subtractor",'font-weight="700"')+
    label(358,17,"SUB = "+sub,'font-weight="700"')+
    wire("M90 57H424V135",modeInk)+dot(424,57,modeInk);
  for(let i=0;i<4;i++){
    const x=62+(3-i)*94,tap=x+28;
    const a=bit(data.a,i), b=bit(data.b,i), bPrime=bit(data.effectiveB,i);
    body+=label(x-36,39,"A"+subs[i]+" "+a,mid)+"\n"+
      label(x+10,39,"B"+subs[i]+" "+b,mid)+
      wire("M"+(x-36)+" 43V116H"+(x-10)+"V122 M"+(x+10)+" 43V69",signalInk)+
      wire("M"+tap+" 57V67L"+(x+23)+" 69",modeInk)+dot(tap,57,modeInk)+
      box(x-2,69,28,22)+label(x+12,84,"XOR",mid+" "+tiny)+
      wire("M"+(x+12)+" 91V122",signalInk)+label(x+17,111,"B′ "+bPrime,tiny)+
      box(x-25,122,50,28)+label(x,141,"FA"+subs[i],mid)+
      wire("M"+x+" 150V171",signalInk)+label(x,187,"S"+subs[i]+" = "+bit(data.sum,i),mid);
    const next=i?x+69:424, from=x+25;
    body+=wire("M"+next+" 135H"+from+"m6 -4l-6 4l6 4",carryInk)+
      label((next+from)/2,130,carryLabels[i]+"="+data.carry[i],mid+" "+tiny);
  }
  body+=wire("M37 135H15V220H45m-6-4l6 4l-6 4 M109 135V220H79m6-4l-6 4l6 4",carryInk)+
    dot(109,135,carryInk)+label(19,163,"C₄="+data.carry[4],tiny)+
    box(45,209,34,22)+label(62,224,"XOR",mid+" "+tiny)+
    wire("M62 231V245",signalInk)+label(71,250,"V = "+data.overflow,'font-weight="700"')+
    label(325,230,"Borrow = "+data.borrow,'font-weight="700"');
  return svg(442,257,"SUB feeds the XOR gates and C0. Carry runs from bit zero to bit three. C3 and C4 enter the overflow XOR.",body);
}
