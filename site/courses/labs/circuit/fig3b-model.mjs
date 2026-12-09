export {cplMeasure as measureFig3b} from './cpl19-model.mjs';
const node={a:'A',ab:'A′',b:'B',bb:'B′',c:'C',cb:'C′'};
const bits=(a,b,c)=>({a,ab:1-a,b,bb:1-b,c,cb:1-c});
export function fig3bProject(kind='and',a=0,b=0,c=1){
 if(!['and','or','xor'].includes(kind)||![a,b,c].every(q=>q===0||q===1))throw Error('Unknown Fig. 3(b) case');
 if(kind==='xor')return fig3bXorProject(a,b,c);
 const pa=kind==='and'?'a':'ab',pb=kind==='and'?'b':'bb',qa=kind==='and'?'ab':'a',qb=kind==='and'?'bb':'b';
 const pairs=[['c',pa,pb,'x'],['a',qa,'x'],['b',qb,'x'],['ab',qa,'xb'],['bb',qb,'xb'],['cb',pa,pb,'xb']];
 const s=Object.entries(bits(a,b,c)).map(([p,n])=>({id:'v'+p,kind:'dc',p,n:'0',v:n*1.8}));
 const mos=(id,d,g,s)=>({id:'m'+id,kind:'mos',d,g,s,b:'0',model:'NDEV',w:1,l:.18});
 const parts=[...s,...pairs.flatMap(([p,g,k,out])=>out?
  [mos(p+'1','mid'+p,g,p),mos(p+'2',out,k,'mid'+p)]:[mos(p,k,g,p)]),
  ...['x','xb'].map(p=>({id:'c'+p,kind:'cap',p,n:'0',ff:20}))];
 return {version:1,title:'A5 p5-19 Fig3b '+kind,parts,nets:['0','a','ab','b','bb','c','cb','x','xb','midc','midcb'],probes:['x','xb'].map(net=>({kind:'voltage',net})),tran:{step:'10p',stop:'1n',max:'10p'}};
}
export function branchesFig3b(p){
 const kind=p.title.split(' ').at(-1), base=fig3bProject(kind);
 const devices=p.parts.filter(x=>x.kind==='mos'), ref=base.parts.filter(x=>x.kind==='mos');
 if(devices.length!==8||devices.some((d,i)=>['id','d','g','s','b','model'].some(k=>d[k]!==ref[i][k])))throw Error('Unexpected source topology');
 const voltage=Object.fromEntries(p.parts.filter(x=>x.kind==='dc').map(x=>[x.p,x.v]));
 return ['c','a','b','ab','bb','cb'].map(source=>{
  const series=(source==='c'||source==='cb')?[source+'1',source+'2']:[source];
  const transistors=series.map(k=>devices.find(d=>d.id==='m'+k));
  return {source,transistors,rail:transistors.at(-1).d,active:transistors.every(d=>voltage[d.g]===1.8),voltage:voltage[source]};
 });
}
const ink='#254b42',on='#954a23',font='#173f36';
const line=(d,color=ink,w=2)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const text=(x,y,t,o='')=>`<text x="${x}" y="${y}" ${o}>${t}</text>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.5" fill="${ink}"/>`;
export function fig3bSvg(p){
 if(p.title.endsWith('xor'))return fig3bXorSvg(p);
 const isAnd=p.title.endsWith('and'), xs=[95,182,270,435,520,606];
 const devices=branchesFig3b(p).map((r,i)=>{
  const x=xs[i], n=r.transistors.length, ys=n===2?[108,174]:[174], color=r.active?on:ink, w=r.active?3:2;
  const mesh=r.transistors.map((m,j)=>{
   const y=ys[j];return line(`M${x} ${y-18}v6h8v24h-8v6 M${x-7} ${y-12}v24 M${x-28} ${y}H${x-7}`,color,w)+
    text(x-36,y+6,node[m.g],'text-anchor="end" font-size="17"');
  }).join('');
  return text(x,68,node[r.source],'text-anchor="middle" font-weight="700"')+line(`M${x} 76V${ys[0]-18} ${n===2?' M'+x+' 126V156':''} M${x} 192V230`,color,w)+mesh+
    text(x+11,219,r.active?'通':'關','font-size="14" fill="'+color+'"')+dot(x,230);
 }).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="310" viewBox="0 0 680 310" role="img" aria-label="六條傳輸支路、八顆 NMOS、兩個互補原始輸出" font-family="system-ui,sans-serif" font-size="18" fill="${font}"><rect width="680" height="310" rx="8" fill="#f7faf8"/>`+
 text(18,30,'三輸入 CPL｜'+(isAnd?'AND／NAND':'OR／NOR'),'font-weight="700"')+
 line('M95 230H270 M435 230H606 M182 230v25 M520 230v25')+devices+
 text(182,276,isAnd?'X = A·B·C':'X = A+B+C','text-anchor="middle"')+
 text(520,276,isAnd?'X′ = (A·B·C)′':'X′ = (A+B+C)′','text-anchor="middle"')+
 text(18,300,'同名閘極接同一控制線。「通」標示整條支路；同側可同時選通兩路。','font-size="14"')+'</svg>';
}
const parityParts=[
 ['ma1','t','a','b'],['ma2','t','ab','bb'],['ma3','tb','ab','b'],['ma4','tb','a','bb'],
 ['mc1','l','cb','t'],['mc2','l','c','tb'],['mc3','r','c','t'],['mc4','r','cb','tb'],
];
function fig3bXorProject(a,b,c){
 const parts=[...Object.entries(bits(a,b,c)).map(([p,n])=>({id:'v'+p,p,n:'0',kind:'dc',v:n*1.8})),
  ...parityParts.map(([id,d,g,s])=>({id,d,g,s,b:'0',kind:'mos',w:1,l:.18,model:'NDEV'})),
  ...['l','r'].map(p=>({id:'c'+p,p,n:'0',kind:'cap',ff:20}))];
 return {version:1,title:'A5 p5-19 Fig3b xor',parts,nets:['0','a','ab','b','bb','c','cb','t','tb','l','r'],probes:['t','tb','l','r'].map(net=>({kind:'voltage',net})),tran:{step:'10p',stop:'1n',max:'10p'}};
}
export function traceFig3bXor(p){
 const devices=p.parts.filter(q=>q.kind==='mos');
 if(devices.length!==8||devices.some(({id,d,g,s,b,model},i)=>b!=='0'||model!=='NDEV'||[id,d,g,s].some((x,j)=>x!==parityParts[i][j])))throw Error('Unexpected Fig3b XOR pin or rail');
 const volt=Object.fromEntries(p.parts.filter(q=>q.kind==='dc').map(q=>[q.p,q.v]));
 const select=rail=>devices.find(q=>q.d===rail&&volt[q.g]===1.8)?.s;
 return {devices,voltage:volt,inputs:Object.fromEntries(['t','tb','l','r'].map(x=>[x,select(x)]))};
}
function fig3bXorSvg(p){
 const {devices,voltage}=traceFig3bXor(p), common={...node,t:'T',tb:'T′',l:'L',r:'R'}, palette={...node};
 const xs=[139,255,425,541], display=(dev,y)=>{
  const i=devices.indexOf(dev)%4,x=xs[i],colored=voltage[dev.g]===1.8,onColor=colored?on:ink, w=colored?3:2;
  return line(`M${x} ${y-16}v6h8v20h-8v6 M${x-7} ${y-10}v20 M${x-29} ${y}H${x-7} M${x} ${y+16}v32`,onColor,w)+
   text(x-35,y+5,palette[dev.g],'text-anchor="end" font-size="16"')+text(x+13,y+34,colored?'通':'關','font-size="13" fill="'+onColor+'"')+dot(x,y+48);
 };
 const row=(index,top)=>{
  const y=top+90, devs=devices.slice(index*4,index*4+4), active=i=>voltage[devs[i].g]===1.8?on:ink, lw=i=>voltage[devs[i].g]===1.8?3:2;
  return line(`M139 ${top}V${y-16} M541 ${top}V${y-16}`,active(0),lw(0))+
   line(`M139 ${top+19}H425V${y-16}`,active(2),lw(2))+
   // White halo makes the crossing at 425 a bridge, not a junction.
   line(`M541 ${top+35}H431 Q425 ${top+22} 419 ${top+35} H255V${y-16}`,'#f7faf8',7)+
   line(`M541 ${top+35}H431 Q425 ${top+22} 419 ${top+35} H255V${y-16}`,active(1),lw(1))+
   devs.map(d=>display(d,y)).join('')+
   line(`M139 ${y+48}H255 M425 ${y+48}H541 M197 ${y+48}v16 M483 ${y+48}v16`)+dot(197,y+48)+dot(483,y+48)+dot(139,top+19)+dot(541,top+35)+
   text(139,top-8,common[devs[0].s],'text-anchor="middle" font-weight="700"')+text(541,top-8,common[devs[3].s],'text-anchor="middle" font-weight="700"');
 };
 return `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="467" viewBox="0 0 680 467" role="img" aria-label="原圖兩組四顆 NMOS，左內部 T 與右內部 T′ 接到第二階段，左輸出 XNOR，右輸出 XOR" font-family="system-ui,sans-serif" font-size="18" fill="${font}"><rect width="680" height="467" rx="8" fill="#f7faf8"/>`+
 text(18,27,'三輸入 CPL｜XOR／XNOR','font-weight="700"')+
 text(19,73,'第一層','font-size="15"')+row(0,66)+
 text(197,248,'T','text-anchor="middle" font-weight="700"')+text(483,248,'T′','text-anchor="middle" font-weight="700"')+
 text(19,280,'第二層','font-size="15"')+row(1,270)+
 text(197,450,'L：XNOR','text-anchor="middle" font-weight="700"')+text(483,450,'R：XOR','text-anchor="middle" font-weight="700"')+
 '</svg>';
}
