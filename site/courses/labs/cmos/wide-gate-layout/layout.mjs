export const models={
 a:{title:'(a) 單閘極',active:[52,83,251,94],stripes:[168],contacts:[[92,130,'S'],[267,130,'D']],drain:'右端汲極',channels:1},
 b:{title:'(b) 雙指閘極',active:[43,83,282,94],stripes:[111,239],contacts:[[73,130,'S'],[181,130,'D'],[291,130,'S']],drain:'共用中央汲極',channels:2},
 c:{title:'(c) 方環閘極',active:[86,55,188,148],ring:[125,76,110,110,19],contacts:[[179,130,'D'],[180,65,'S'],[100,130,'S'],[259,130,'S'],[180,195,'S']],drain:'方環內的中央汲極',channels:4}
};
const rect=(a,color,stroke,more='')=>`<rect x="${a[0]}" y="${a[1]}" width="${a[2]}" height="${a[3]}" fill="${color}" stroke="${stroke}" ${more}/>`;
const tx=(x,y,s,size=14,anchor='start')=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}">${s}</text>`;
export function geometry(id){
 const m=models[id];if(!m)throw Error('Unknown MOS layout');
 const [l,t,w,h]=m.active;const inside=(x,y)=>x-4>l&&x+4<l+w&&y-4>t&&y+4<t+h;
 if(m.contacts.some(([x,y])=>!inside(x,y)))throw Error('Contact not on active area');
 if(m.contacts.filter(x=>x[2]==='D').length!==1)throw Error('Expected single drain contact');
 if(m.ring){
  const [x,y,w,h,k]=m.ring;
  for(const [cx,cy,role] of m.contacts){
   const center=cx-4>x+k&&cx+4<x+w-k&&cy-4>y+k&&cy+4<y+h-k;
   const exterior=cx+4<x||cx-4>x+w||cy+4<y||cy-4>y+h;
   if((role==='D'&&!center)||(role==='S'&&!exterior))throw Error('Contact touches ring or wrong side');
  }
 } else {
  for(const [cx] of m.contacts)if(m.stripes.some(gx=>cx+4>=gx&&cx-4<=gx+14))throw Error('Gate/contact overlap');
  const drain=m.contacts.find(p=>p[2]==='D')[0];
  if(id==='a'&&!(drain>m.stripes[0]+14))throw Error('Drain must be right');
  if(id==='b'&&!(drain>m.stripes[0]+14&&drain<m.stripes[1]))throw Error('Drain must be shared');
 }
 return m;
}
export function draw(id,layers={active:true,gate:true,contacts:true}){
 const m=geometry(id),ink='#1a3635',poly='#efb891',polyEdge='#9c593f';
 let out=rect([1,1,356,267],'#f8fcfb','#c4dbd1','rx="12"')+tx(16,26,m.title,17);
 if(layers.active)out+=rect(m.active,'#aedbc8','#3b866f','stroke-width="2"');
 if(layers.gate){
  if(m.ring){const [x,y,w,h,k]=m.ring;out+=`<path d="M${x} ${y}h${w}v${h}h-${w}z M${x+k} ${y+k}h${w-2*k}v${h-2*k}h-${w-2*k}z" fill="${poly}" stroke="${polyEdge}" stroke-width="2" fill-rule="evenodd"/>`;}
  else out+=m.stripes.map(x=>rect([x,54,14,151],poly,polyEdge,'stroke-width="2"')).join('');
 }
 function dim(x1,y1,x2,y2,label,lx,ly){
  const v=x1===x2;
  return `<path d="M${x1} ${y1}L${x2} ${y2} M${x1-(v?4:0)} ${y1-(v?0:4)}l${v?8:0} ${v?0:8} M${x2-(v?4:0)} ${y2-(v?0:4)}l${v?8:0} ${v?0:8}" fill="none" stroke="#234651" stroke-width="1.15"/>`+tx(lx,ly,label,12,'middle');
 }
 if(layers.gate&&layers.active){
  if(id==='a')out+=dim(37,83,37,177,'W',27,134)+dim(182,69,303,69,'X',241,63)+dim(168,211,182,211,'L',194,215);
  if(id==='b')out+=dim(34,83,34,177,'W',24,134)+dim(125,70,239,70,'X',182,63);
  if(id==='c')out+=dim(144,111,216,111,'X',180,106);
 }
 if(layers.contacts)out+=m.contacts.map(([x,y,role])=>rect([x-4,y-4,8,8],'#152e36','#fff')+tx(x+8,y+5,role)).join('');
 out+=tx(16,231,`${m.drain} · ${m.channels} 個有效通道邊`)+tx(16,251,'S：源極　D：汲極｜上視示意，非等比例',12);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="358" height="269" viewBox="0 0 358 269" role="img"><title>${m.title}的 MOS 版圖</title><g font-family="system-ui,sans-serif" fill="${ink}">${out}</g></svg>`;
}
