import {compileMos,readMos,atMos} from './mos-transient.mjs';
import {runDeck} from '../cmos/spice-session.mjs';
const dc=(p,v)=>({id:p==='vdd'?'vdd':'v'+p,p,n:'0',kind:'dc',v:1.8*v});
const mos=(id,k,d,g,s,w=k==='p'?2:1)=>({id:'m'+id,kind:'mos',model:k==='p'?'PDEV':'NDEV',d,g,s,b:k==='p'?'vdd':'0',w,l:.18});
export function cplProject({a=1,b=0,s=1,restore=true}={}){
 if(![a,b,s].every(x=>x===1||x===0))throw Error('Only binary stable inputs are supported');
 const parts=[dc('vdd',1),dc('a',a),dc('ab',1-a),dc('b',b),dc('bb',1-b),dc('s',s),dc('sb',1-s),
  mos('a','n','x','s','a'),mos('b','n','x','sb','b'),mos('bb','n','xb','sb','bb'),mos('ab','n','xb','s','ab')];
 if(restore)parts.push(mos('rx','p','x','xb','vdd',.25),mos('rxb','p','xb','x','vdd',.25));
 parts.push(mos('yn','n','y','xb','0'),mos('yp','p','y','xb','vdd'),mos('ybn','n','yb','x','0'),mos('ybp','p','yb','x','vdd'));
 for(const p of ['x','xb','y','yb'])parts.push({id:'c'+p,kind:'cap',p,n:'0',ff:20});
 return {version:1,title:'A5 p5-19 CPL selector',parts,nets:[...new Set(parts.flatMap(q=>q.kind==='mos'?[q.d,q.g,q.s,q.b]:[q.p,q.n]))],probes:[...['x','xb','y','yb'].map(net=>({kind:'voltage',net})),{kind:'sourceCurrent',source:'vdd'}],tran:{step:'10p',stop:'1n',max:'10p'}};
}
export async function cplMeasure(p){
 const deck=compileMos(p),raw=readMos(p,await runDeck(deck));
 return {deck,raw,sample:atMos(raw,.8)};
}
const ink='#244c44',feed='#803e76', warm='#963f1b';
const line=(d,c=ink,w=2.2)=>`<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none"/>`;
const txt=(x,y,s,other='')=>`<text x="${x}" y="${y}" ${other}>${s}</text>`;
const circ=(x,y,c=ink,fill=c,r=3.4)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${c}" stroke-width="2" fill="${fill}"/>`;
const lab={a:'A',ab:'A′',b:'B',bb:'B′',s:'S',sb:'S′',x:'X',xb:'X′',y:'Y',yb:'Y′'};
export function cplSvg(p){
 const parts=Object.fromEntries(p.parts.map(el=>[el.id,el]));
 const s=parts.vs.v===1.8;
 const cpl=(['ma','mb','mbb','mab']).map((name,i)=>{
  const d=parts[name],x=[88,230,405,547][i], y=282, selected=(d.g==='s')===s, c=selected?warm:ink;
  if(!d||d.d!==(i<2?'x':'xb'))throw Error('CPL layout needs exact two-rail topology');
  return line(`M${x} 235V${y-14}h8v28h-8V325 M${x-5} ${y-14}v28 M${x-32} ${y}H${x-5}`,c,selected?3.5:2.2)+txt(x-45,y-7,lab[d.g])+txt(x-5,346,lab[d.s]);
 }).join('');
 const rest=parts.mrx&&parts.mrxb;
 if(rest&&(parts.mrx.g!=='xb'||parts.mrx.d!=='x'||parts.mrxb.g!=='x'||parts.mrxb.d!=='xb'))throw Error('CPL feedback pins do not match');
 const inv=(x,l,r)=>{
  if(parts[l==='x'?'mybn':'myn'].g!==l||parts[l==='x'?'mybp':'myp'].d!==r)throw Error('CPL output pin mismatch');
  return line(`M${x} 235V109 M${x-18} 109L${x} 79L${x+18} 109Z M${x} 71V58`)+circ(x,75,ink,'#f7faf8',4)+txt(x-6,49,lab[r])+circ(x,235)+txt(l==='x'?108:491,222,lab[l]);
 };
 const f=rest?line('M226 127H400 M250 127V154h8v26h-8V235 M376 127V154h-8v26h8V235',feed)+txt(295,117,'VDD','fill="'+feed+'"')+
 line('M264 154v26 M362 154v26 M273 167H294L330 204H440V235 M353 167H334L298 210H153V235',feed)+circ(269,167,feed,'#f7faf8',4)+circ(357,167,feed,'#f7faf8',4)+
 circ(250,235,feed)+circ(376,235,feed)+circ(440,235,feed)+circ(153,235,feed):'';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="390" viewBox="0 0 640 390" role="img" aria-label="CPL 兩組 NMOS 選擇、交叉 PMOS 上拉與反相輸出" font-family="system-ui,sans-serif" font-size="19" fill="'+ink+'"><rect width="640" height="390" rx="8" fill="#f7faf8"/>'+
 txt(16,27,rest?'CPL｜兩組 NMOS 選擇、交叉 PMOS 上拉':'CPL｜移除兩顆回授 PMOS','font-weight="700"')+
 line('M88 235H250 M376 235H547')+circ(230,235)+circ(405,235)+inv(176,'x','yb')+inv(470,'xb','y')+f+cpl+
 txt(16,374,'粗線支路：被選中的 NMOS；交叉回授線在交點不相接。','font-size="15"')+'</svg>';
}
