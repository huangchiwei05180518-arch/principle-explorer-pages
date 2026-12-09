import {cases,devices,sourceSides} from './mux49-model.mjs';
const style='font-family="system-ui,sans-serif" font-size="18" fill="#23443b"';
const t=(x,y,txt)=>`<text x="${x}" y="${y}">${txt}</text>`;
const wire=(d,color='#35483e',dash='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="2.5"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
const dot=(x,y,col='#35483e')=>`<circle cx="${x}" cy="${y}" r="3.8" fill="${col}"/>`;
const bubble=(x,y)=>`<circle cx="${x}" cy="${y}" r="4.2" fill="#fafaf3" stroke="#35483e" stroke-width="2"/>`;
const gLabel={a:'A',b:'B',s:'S',sb:'S̄'};
function symbolForm(){
 return sourceSides.map(({input,ng,pg,internal},i)=>{
  const y=113+i*132;
  return wire(`M67 ${y}H94 M94 ${y-17}v34l46 -17z M150 ${y}H216 M264 ${y}H326`)+
   bubble(145,y)+dot(176,y)+t(51,y+6,input.toUpperCase())+t(161,y-10,internal.toUpperCase())+
   `<rect x="216" y="${y-12}" width="48" height="24" rx="3" fill="#f5faf0" stroke="#35483e" stroke-width="2.5"/>`+
   wire(`M240 ${y-13}v-24 M240 ${y+17}v21`)+bubble(240,y+13)+t(247,y-31,gLabel[ng])+t(247,y+42,gLabel[pg]);
 }).join('')+wire('M326 113V245 M326 179h56')+dot(326,179)+t(387,185,'Ȳ');
}
function trans(q,x,y){
 const p=q.kind==='p',offset=p?5:0, gate=gLabel[q.g];
 return wire(`M${x} ${y-22}v15h-10v14h10v15 M${x-18} ${y-8}v16 M${x-47} ${y}h${29-offset*2}`)+
  (p?bubble(x-23,y):'')+t(x-68,y+6,gate);
}
function transForm(which){
 const d=devices(which);
 const tied=which==='tg-transistor', col='#206985';
 const topology=sourceSides.map(({internal},i)=>{
  const x=122+i*161, rail=x+44;
  return wire(`M${x} 48v12 M${x} 104v17 M${x} 165v28 M${x} 237v17 M${x} 298v14`)+
  [0,1,2,3].map((_,j)=>trans(d[i*4+j],x,[82,143,215,276][j])).join('')+
  dot(x,179)+
  (tied?wire(`M${x} 112H${rail}V246H${x}`,col,'6 4')+dot(x,112,col)+dot(x,246,col)+t(rail+6,153,internal.toUpperCase()):'');
 }).join('');
 return wire('M122 48H283 M122 312H283 M122 179H384 M202 312v9m-12 0h24m-20 5h16m-12 5h8')+
  t(176,39,'VDD')+t(390,185,'Ȳ')+topology;
}
export function muxSvg(which){
 if(!cases.includes(which))throw Error('Unknown topology');
 const headings={'tg-symbol':'(a) 前級反相器＋傳輸閘','tg-transistor':'(b) 電晶體接線：N1、N2 各短接一對節點',static:'靜態 CMOS：內部節點各自分開'};
 const h=which==='tg-symbol'?315:360;
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 430 ${h}" role="img" aria-label="${headings[which]}" ${style}>
 <rect width="430" height="${h}" fill="#fafaf3" rx="8"/><text x="12" y="23" font-weight="650">${headings[which]}</text>${which==='tg-symbol'?symbolForm():transForm(which)}</svg>`;
}
