import {label,svg,wire} from "./svg.mjs";
import {bit,bits,compress} from "./u7-model.mjs";

const mid='text-anchor="middle"', bold='font-weight="700"';
const ink="#415b54", sumInk="#087366", carryInk="#624784";
const box=(x,y,w,h)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#eef3ec" stroke="'+ink+'"/>';
const powers=["⁰","¹","²","³","⁴"];

export function columnSchematic(data) {
  const pos=i=>370-70*i;
  let body=label(12,19,"A, B, C → Four parallel full adders",bold);
  for(let i=0;i<=4;i++)body+=label(pos(i),45,"2"+powers[i],mid);
  for(let i=0;i<4;i++){
    const x=pos(i), k=data.carryRow>>i&1;
    [data.a,data.b,data.c].forEach((word,j)=>{
      const pin=x+(j-1)*17;
      body+=label(pin,68,bit(word,i),mid)+wire("M"+pin+" 72V90",ink);
    });
    body+=box(x-25,90,50,25)+label(x,108,"FA "+i,mid)+
      wire("M"+(x+12)+" 115V132",sumInk)+label(x+12,144,"S "+bit(data.sumRow,i),mid)+
      wire("M"+(x-12)+" 115V126 L"+(pos(i+1)-11)+" 186",carryInk)+
      label(pos(i+1)-11,202,"K "+k,mid);
  }
  body+=label(365,202,"K 0",mid)+label(12,144,"Sum",bold)+label(12,202,"Carry",bold);
  body+=wire("M82 220H405",ink)+label(12,246,"Final CPA",bold)+
    label(128,246,bits(data.sumRow,6)+" + "+bits(data.shifted,6)+" = "+bits(data.sum,6));
  return svg(426,260,"Each full adder sends its sum straight down and its carry one column left. The final carry-propagate adder adds the two rows.",body);
}

export function sixRows(a,b,c) {
  const inputs=[a,b,c,5,9,3];
  const left=compress(...inputs.slice(0,3)), right=compress(...inputs.slice(3));
  const third=compress(left.sumRow,right.sumRow,right.shifted);
  const fourth=compress(left.shifted,third.sumRow,third.shifted);
  return {inputs,left,right,third,fourth};
}

export function treeSchematic(tree) {
  const {inputs,left,right,third,fourth}=tree;
  const values=(x,y,v)=>label(x,y,v,mid);
  const stage=(x,y)=>box(x-52,y,104,26)+label(x,y+18,"3 → 2  CSA",mid);
  let body=label(13,18,"Six rows → Four → Three → Two",bold);
  [72,101,130,270,299,328].forEach((x,i)=>{
    body+=values(x,43,inputs[i])+wire("M"+x+" 48V62",ink);
  });
  body+=stage(101,62)+stage(299,62)+
    wire("M84 88V200H215V217",carryInk)+wire("M118 88V114H219V135",sumInk)+
    wire("M282 88V115H240V135",sumInk)+wire("M316 88V122H261V135",carryInk)+
    values(68,107,left.shifted)+values(135,107,left.sumRow)+values(266,107,right.sumRow)+values(331,107,right.shifted)+
    stage(240,135)+
    wire("M223 161V185H240V217",sumInk)+wire("M257 161V185H265V217",carryInk)+
    values(207,178,third.sumRow)+values(282,178,third.shifted)+stage(240,217)+
    wire("M223 243V275 M257 243V275",ink)+values(204,263,fourth.sumRow)+values(282,263,fourth.shifted)+
    box(188,275,104,26)+label(240,293,"Final CPA",mid)+wire("M240 301V313",ink)+values(240,331,fourth.sum);
  body+=label(12,135,"Bypass",bold)+label(12,153,"to Level 3",bold)+
    label(359,79,"Level 1")+label(359,152,"Level 2")+label(359,234,"Level 3");
  return svg(412,342,"Four carry-save blocks take six rows to two in three levels. One shifted carry row bypasses the second level and feeds the third. A final carry-propagate adder produces the total.",body);
}
