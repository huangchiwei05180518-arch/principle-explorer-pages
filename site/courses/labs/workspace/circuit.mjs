import {ink,label,svg,wire} from './svg.mjs';

const signal='#065e54';
const center=(x,y,value,extra='')=>label(x,y,value,'text-anchor="middle" '+extra);
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3" fill="${signal}"/>`;
const ground=(x,y)=>wire(`M${x-9} ${y}h18m-15 4h12m-9 4h6`);
const endArrow=(x,y)=>wire(`M${x-6} ${y-4}l6 4l-6 4`,signal);
const rectangle=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#dcefe6" stroke="${signal}"/>`;

function mos(x,y,type){
  return wire(`M${x} ${y-11}h-11v22h11 M${x-19} ${y-8}v16`)+
    (type==='p'?`<circle cx="${x-24}" cy="${y}" r="4" fill="#f9f6ee" stroke="${ink}"/>`:'');
}
function mosInput(x,y,type,to){
  return wire(`M${to} ${y}H${x-(type==='p'?28:19)}`);
}
function pseudo(deck){
  const width=Number(deck.match(/^Mload .*? W=([\d.]+)u/m)[1]);
  return center(183,20,'VDD')+
    wire('M163 25H203 M183 25V48 M183 70V139 M183 161V184 M183 104H280')+
    mos(183,59,'p')+mos(183,150,'n')+mosInput(183,59,'p',114)+mosInput(183,150,'n',114)+
    wire('M114 59v16')+ground(114,75)+ground(183,184)+dot(183,104)+
    label(209,59,'PMOS '+width.toFixed(2)+' µm')+label(209,153,'NMOS 1.00 µm')+
    label(95,154,'A')+label(286,109,'Y')+center(201,215,'Always-on pull-up');
}
function sharing(deck){
  const keeper=/^Mkeep\s/m.test(deck);
  const x=143;
  let out=center(x,18,'VDD')+wire('M123 23H163 M143 23V37 M143 59V88 M143 110V129 M143 151V170 M143 192V204')+
    ground(x,204)+wire('M143 71H284',signal)+wire('M143 120H201',signal)+dot(x,71)+dot(x,120)+
    label(204,125,'X · 10 fF')+label(202,67,'D · 15 fF');
  for(const [y,type,gate] of [[48,'p','CLK'],[99,'n','A'],[140,'n','B = 0'],[181,'n','CLK']]){
    out+=mos(x,y,type)+mosInput(x,y,type,96)+label(91,y+4,gate,'text-anchor="end"');
  }
  if(keeper){
    out+=wire('M143 23H338V37 M338 59V71H284',signal)+mos(338,48,'p')+mosInput(338,48,'p',298)+
      label(291,52,'O','text-anchor="end"')+label(294,96,'PMOS keeper')+label(294,116,'O = NOT D');
  }else out+=label(294,96,'No keeper');
  return out;
}
function domino(deck){
  const viaGate=deck.match(/^Meval2\s+\S+\s+(\S+)/m)[1];
  const buffered=viaGate==='o1';
  const idle=/^Va a 0 0\s*$/m.test(deck);
  return center(200,29,'Common precharge / evaluate clock')+
    wire('M102 60V45H312V60','#728783','stroke-dasharray="4 3"')+
    rectangle(57,62,90,59)+rectangle(267,62,90,59)+
    center(102,87,'Stage 1')+center(102,107,'Dynamic')+
    center(312,87,'Stage 2')+center(312,107,'Dynamic')+
    wire('M31 92H57 M147 92H267 M357 92H386',signal)+endArrow(57,92)+endArrow(267,92)+
    label(20,87,'A')+center(158,79,'D1')+center(377,79,'D2')+
    (buffered?rectangle(180,75,54,34)+center(207,97,'INV')+center(247,78,'O1'):center(207,82,'Direct'))+
    center(200,159,buffered?'Stage 2 gate = O1':'Stage 2 gate = D1')+
    center(200,184,idle?'A stays low':'A rises at 2 ns');
}
const focus={pseudo,sharing,domino};
export function circuit(caseId,deck) {
  return svg(400,226,'Key circuit connections',focus[caseId](deck));
}
