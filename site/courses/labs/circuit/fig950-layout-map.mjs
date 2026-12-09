// Figure 9.50 original-topology review; approximate visual guide coordinates, NOT physical design rules.
export const source=Object.freeze({printedPage:'5-17',pdfIndex:16,sha256:'c23b2ca09aaf78abf82605fef4c4d838b02fe89ceef8f4c991d543663529dd92',cropPDF:[365,72,555,224],viewScale:4});
const panelData={
 a:{x:[59,128,196,265,332],g:[93,162,230,299],top:[136,181,225],bottom:395,ext:[24,367,382],rail:[34,504],jog:[56,305,486],tie:true},
 b:{x:[459,517,570,625,680],g:[493,535,603,646],top:[136,181,225],bottom:395,ext:[423,715,733],rail:[34,504],jog:[56,305,486],tie:false},
};
const dk=['p','n'];
const pad=(x,y)=>[x,y];
const row=(type,tie)=>[type==='p'?'vdd':'0',tie?'n1':'n1'+type,'yb',tie?'n2':'n2'+type,type==='p'?'vdd':'0'];
const off=(x,y,d)=>[x+d,y];
function rectAround(xw,xh,yw,yh){return {x0:xw,x1:xh,y0:yw,y1:yh};}
export function figureVariant(key){
 const r=panelData[key];if(!r)throw new RangeError('Select (a) or (b)');
 const [x0,x1,x2,x3,x4]=r.x,[ga,g1,g2,gb]=r.g,[yt,yb]=r.rail,[ywrap,jog,yret]=r.jog;
 const bands={
  p:{range:[109,253],gates:['a','sb','s','b'],regions:row('p',r.tie),contacts:r.top},
  n:{range:[359,432],gates:['a','s','sb','b'],regions:row('n',r.tie),contacts:[r.bottom]},
 };
 const gates=[
  {net:'a',points:[[ga,92],[ga,451]]},
  {net:'b',points:[[gb,92],[gb,451]]},
  {net:'s',points:[[g2,92],[g2,jog],[g1,jog],[g1,451]]},
  {net:'sb',points:[[g1,270],[g1,ywrap],[r.ext[2],ywrap],[r.ext[2],yret],[g2,yret],[g2,341]]},
 ];
 const metal=[
  {net:'vdd',id:'vddLeft',points:[[x0,231],[x0,yt],[r.ext[0],yt]]},
  {net:'vdd',id:'vddRight',points:[[x4,231],[x4,yt],[x0,yt],[r.ext[1],yt]]},
  {net:'0',id:'gndLeft',points:[[x0,395],[x0,yb],[r.ext[0],yb]]},
  {net:'0',id:'gndRight',points:[[x4,395],[x4,yb],[x0,yb],[r.ext[1],yb]]},
  {net:'yb',id:'out',points:[[x2,130],[x2,403]]},
  ...(r.tie?[{net:'n1',id:'n1strap',points:[[x1,130],[x1,403]]},{net:'n2',id:'n2strap',points:[[x3,130],[x3,403]]}]:[]),
 ];
 const contacts=dk.flatMap(type=>bands[type].contacts.flatMap(y=>r.x.flatMap((x,i)=>{
  if(!r.tie&&[1,3].includes(i))return [];
  const net=bands[type].regions[i];
  const wire=net==='vdd'?(i===0?'vddLeft':'vddRight'):net==='0'?(i===0?'gndLeft':'gndRight'):net==='yb'?'out':net+'strap';
  return [{row:type,i,point:pad(x,y),net,wire}];
 })));
 return {key,orderX:r.g,bands,gates,metal,contacts,source};
}
const between=(x,a,b)=>x>=Math.min(a,b)&&x<=Math.max(a,b);
function hits(path,[x,y]){
 return path.points.slice(1).some(([b,d],i)=>{const [a,c]=path.points[i];return (a===x&&b===x&&between(y,c,d))||(c===y&&d===y&&between(x,a,b));});
}
export function topologyFromRows(m){
 return dk.flatMap(k=>m.bands[k].gates.map((g,i)=>{
  const [a,b]=m.bands[k].regions.slice(i,i+2);
  return [k,g,...[a,b].sort()].join(':');
 }));
}
export function verifyFigure(m){
 const fail=why=>{throw Error(`Figure 9.50(${m.key}) ${why}`);};
 if(!m||!['a','b'].includes(m.key))fail('unknown layout');
 const tie=m.key==='a',ct={p:0,n:0},unique=new Set();
 const hasSpan=(track,x,[y1,y2])=>[y1,y2].every(y=>hits(track,[x,y]));
 for(const k of dk){
  const b=m.bands[k];
  if(m.orderX.length!==4||b.gates.length!==4||b.regions.length!==5)fail('four gate stripes/five regions');
  b.gates.forEach((g,i)=>{
   if(!hasSpan(m.gates.find(x=>x.net===g),m.orderX[i],b.range))fail('gate jog does not cross its row diffusion');
   if(m.gates.some(track=>track.net!==g&&hasSpan(track,m.orderX[i],b.range)))fail('unexpected gate stripe in row');
  });
 }
 for(const {row,i,point,net,wire} of m.contacts){
  const [x,y]=point,gx=m.orderX, band=m.bands[row];
  if(!between(y,...band.range)||i!==gx.filter(p=>p<x).length||gx.includes(x)||band.regions[i]!==net)fail('contact-to-diffusion association');
  const track=m.metal.find(x=>x.id===wire);
  if(!track||track.net!==net||!hits(track,point)||m.metal.some(path=>path.net!==net&&hits(path,point)))fail('contact landing on wrong metal net');
  if(unique.has(point.join(',')))fail('duplicate contact center');
  unique.add(point.join(','));ct[row]++;
 }
 if(ct.p!==(tie?15:9)||ct.n!==(tie?5:3))fail('contact count');
 for(const [i,name] of [[1,'n1'],[3,'n2']]){
  const touching=m.contacts.filter(c=>c.i===i);
  if(tie&&(touching.length!==4||touching.some(c=>c.wire!==name+'strap')))fail('intermediate contacts do not share their strap');
  if(!tie&&(touching.length||m.metal.some(p=>p.net===name)))fail('split nodes must not be joined by a strap');
 }
 for(const type of dk)if(!m.contacts.some(c=>c.row===type&&c.net==='yb'&&c.wire==='out'))fail('output lacks a row contact');
 for(const path of [...m.metal,...m.gates])if(path.points.slice(1).some(([x,y],i)=>x!==path.points[i][0]&&y!==path.points[i][1]))fail('paths must be orthogonal');
 return {ct,channels:topologyFromRows(m)};
}
