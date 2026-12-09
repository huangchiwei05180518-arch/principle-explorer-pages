import {colors,label,wire} from './svg.mjs';

const ink=colors[0], returnInk=colors[1];
const mid=(x,y,value,size=15)=>label(x,y,value,`text-anchor="middle" font-size="${size}"`);
const arrow=(x,y)=>wire(`M${x-5} ${y-4}l5 4-5 4`,ink);
const xor=(x,y)=>`<circle cx="${x}" cy="${y}" r="9" fill="#f9f6ee" stroke="${ink}"/>`+mid(x,y+5,'⊕',16);
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="2.7" fill="${returnInk}"/>`;
function ff(x,y,name,value) {
  return `<rect x="${x}" y="${y}" width="49" height="38" rx="2" fill="#e0eee7" stroke="${ink}"/>`+
    mid(x+24.5,y+15,name)+mid(x+24.5,y+32,value,16);
}
export function lfsrCircuit(q,tap) {
  const positions=[48,133,218,303],y=106;
  const branches=[0,1,2,3].map((i)=>{
    const x=positions[i];
    const to=positions[i+1]??379;
    return wire(`M${x+49} ${y}H${to}`,ink)+arrow(to,y)+ff(x,y-19,'Q'+(3-i),q[i]);
  }).join('');
  const tapX=positions[3-tap]+64;
  return branches+wire('M352 106H366V53H21V85',returnInk)+dot(366,106)+
    wire(`M${tapX} 106V69H29q-8 -9 -16 0H6V106H12`,returnInk)+dot(tapX,106)+
    wire('M21 85V97M30 106H48',ink)+arrow(48,106)+xor(21,106)+
    mid(204,48,'Q0 feedback')+mid((tapX+30)/2,87,'Q'+tap+' tap');
}
export function misrCircuit(q,inputs) {
  const xs=[29,116,203,310], y=114;
  const stages=xs.map((x,i)=>{
    const to=xs[i+1]??385;
    return wire(`M${x} 76V105M${x+9} ${y}H${x+20}m-5-4 5 4-5 4`,ink)+
      wire(`M${x+69} ${y}H${i===2?278:i===3?to:to-9}`,ink)+
      (i===3?arrow(385,y):'')+xor(x,y)+ff(x+20,y-19,'Q'+i,q[i])+mid(x,71,'I'+i+'='+(inputs?.[i]??'–'),14);
  }).join('');
  return stages+wire('M379 114H385V44H11V114H20M287 44V104',returnInk)+dot(379,114)+dot(287,44)+
    xor(287,114)+wire('M296 114H301',ink)+mid(158,40,'Q3 feedback');
}
