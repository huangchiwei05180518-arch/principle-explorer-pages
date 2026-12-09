import {figureVariant,verifyFigure} from './fig950-layout-map.mjs';

export const allLayers=Object.freeze({diffusion:true,gate:true,metal:true,contacts:true});
export const netNames=Object.freeze({a:'A',b:'B',s:'S',sb:'S̄',yb:'Ȳ',n1:'N1',n2:'N2',n1p:'N1p',n1n:'N1n',n2p:'N2p',n2n:'N2n',vdd:'VDD','0':'GND'});
const validNet=(model,n)=>model.gates.some(q=>q.net===n)||Object.values(model.bands).some(q=>q.regions.includes(n));
export function markerFor(m,n){
 if(!validNet(m,n))return '這個版本沒有此網路。';
 const rows=Object.entries(m.bands).flatMap(([k,row])=>row.regions.some(x=>x===n)?[k==='p'?'上排':'下排']:[]);
 const count=m.contacts.filter(c=>c.net===n).length;
 if(rows.length)return netNames[n]+'：'+rows.join('、')+'擴散區，'+count+' 個圖上接點。';
 return netNames[n]+'：同一條控制閘線，跨過上排與下排。';
}
const selColor='#a31656';
const metalColor='#42708d', railColor='#3e6283', gateColor='#6c5540';
const x=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const txt=(xx,yy,s,attr='')=>`<text x="${xx}" y="${yy}" ${attr}>${x(s)}</text>`;
const rect=(xx,y,w,h,fill,attr='')=>`<rect x="${xx}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attr}/>`;
const poly=(points,color,w,attr='')=>`<polyline points="${points.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="square" ${attr}/>`;
const name=(net,sel)=>net===sel?selColor:'#193c36';

export function layoutSvg(key,options={}){
 const m=figureVariant(key), extracted=verifyFigure(m), visible={...allLayers,...options.layers}, sel=validNet(m,options.net)?options.net:'';
 const left=key==='a'?10:412, right=key==='a'?409:762, width=right-left;
 const xbounds=[left+31,...m.orderX,right-61];
 const tied=key==='a';
 const badges=[];
 const title=tied?'(a) 加上 N1、N2 短接':'(b) N1p／N1n、N2p／N2n 分開';
 const titleAndFrame=rect(left,0,width,592,'#f9faf5','rx="10"')+txt(left+13,24,title,'font-size="16" font-weight="700"');
 const badge=(xx,y,net)=>{
  const len=netNames[net].length*7+10;
  return rect(xx-len/2,y-12,len,15,net===sel?'#ffe3ef':'#f9faf5','rx="3"')+
    txt(xx,y,netNames[net],`text-anchor="middle" font-size="13" fill="${name(net,sel)}" font-weight="${net===sel?750:550}"`);
 };
 let diff='', gates='', metal='', cuts='';
 if(visible.diffusion)for(const [k,row] of Object.entries(m.bands)){
  const [top,bot]=row.range, p=k==='p';
  diff+=rect(xbounds[0],top,xbounds[5]-xbounds[0],bot-top,p?'#d4eae0':'#c2def0','stroke="#aebeb2" data-layer="diffusion"');
  row.regions.forEach((net,i)=>{
   const xx=(xbounds[i]+xbounds[i+1])/2;
   if(sel===net)diff+=rect(xbounds[i]+5,top+3,xbounds[i+1]-xbounds[i]-10,bot-top-6,'#f7c4e0','opacity=".8" data-layer="diffusion"');
   badges.push(badge(xx,p?top+12:bot+23,net));
  });
 }
 if(visible.gate)for(const {net,points} of m.gates){
  gates+=poly(points,net===sel?selColor:gateColor,net===sel?12:9,`data-layer="gate" data-net="${net}"`);
  const labelPoint=net==='sb'?[m.orderX[1]+14,86]:[points[0][0],79];
  badges.push(txt(labelPoint[0],labelPoint[1],netNames[net],`text-anchor="middle" fill="${name(net,sel)}" font-size="14" font-weight="700"`));
 }
 if(visible.metal)for(const {id,net,points} of m.metal){
  const w=net==='vdd'||net==='0'?18:17;
  metal+=poly(points,net===sel?selColor:(w===18?railColor:metalColor),net===sel?w+4:w,`data-layer="metal" data-net="${net}" data-track="${id}"`);

 }
 if(visible.contacts)for(const {net,row,point:[xx,y]} of m.contacts){
  const size=net===sel?13:10;
  cuts+=rect(xx-size/2,y-size/2,size,size,net===sel?selColor:'#142b31',`stroke="#fff" stroke-width="1.3" data-layer="contact" data-net="${net}" data-row="${row}"`);
 }
 const caption=rect(left+13,541,10,10,'#d4eae0')+txt(left+28,550,`上排 PMOS · ${extracted.ct.p} 個接點`,'font-size="12" font-weight="650"')+
 rect(left+166,541,10,10,'#c2def0')+txt(left+181,550,`下排 NMOS · ${extracted.ct.n} 個接點`,'font-size="12" font-weight="650"')+
 txt(left+13,572,'依講義座標關係重建 · 非製程尺寸','font-size="12"');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${left} 0 ${width} 592" width="${width}" height="592" role="img" aria-label="${x(title)}" font-family="system-ui,sans-serif" fill="#193c36">
 <title>${x(title)}</title><desc>方塊代表接點。金屬線跨過其他層但沒有接點時不視為相接。版圖僅呈現講義接線，不提供製程或剖面資料。</desc>
 ${titleAndFrame}<g transform="translate(0 9)">${diff}${gates}${metal}${cuts}${badges.join('')}</g>${caption}</svg>`;
}
