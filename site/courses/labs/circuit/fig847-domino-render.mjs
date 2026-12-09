import {compileMos} from './mos-transient.mjs';
import {domino847Project,phases} from './fig847-domino-model.mjs';

const BG='#f7faf8',INK='#244f45',RAW='#8c431f',OUT='#235580';
const path=(d,c=INK,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const txt=(x,y,t,a='')=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const dot=(x,y)=>`<circle cx="${x}" cy="${y}" r="3.3" fill="${INK}"/>`;
const circ=(x,y,r=4)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${BG}" stroke="${INK}" stroke-width="2"/>`;
const est=(w,h,label)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" fill="${INK}" font-family="system-ui,sans-serif" font-size="17"><rect width="${w}" height="${h}" rx="8" fill="${BG}"/>`;
const labels={s:'S',sb:'S′',a:'A',ab:'A′',b:'B',bb:'B′',q:'Q',ql:'Qₗ',qh:'Qₕ',y:'Y',yl:'Yₗ',yh:'Yₕ',phi:'φ'};
const mid='text-anchor="middle"';
const topology=p=>p.parts.filter(x=>x.kind==='mos').map(x=>[x.id,x.d,x.g,x.s,x.b,x.model]);
const stable=p=>{
 const kind=p.title.trim().split(/\s+/).at(-2);
 if(!['single','dual'].includes(kind)||JSON.stringify(topology(p))!==JSON.stringify(topology(domino847Project(kind))))
  throw Error('Fig.8.47 original drawing requires unedited topology; use generic pin view for changed graph.');
 return kind;
};
export function domino847CircuitSvg(p){
 const kind=stable(p), one=kind==='single', width=one?530:720;
 const mos=Object.fromEntries(p.parts.filter(x=>x.kind==='mos').map(x=>[x.id,x]));
 const dev=(xx,yy,d,pm=false)=>{
  const lead=pm?path(`M${xx-30} ${yy}H${xx-16}`)+circ(xx-12,yy):path(`M${xx-30} ${yy}H${xx-7}`);
  return path(`M${xx} ${yy-27}v16h8v22h-8v16 M${xx-7} ${yy-11}v22`)+lead+
   txt(xx-35,yy+5,labels[d.g],'text-anchor="end" font-size="16"');
 };
 const inverter=(x,y,dir,label)=>path(`M${x} ${y-16}v32l${dir*31} -16z M${x+dir*39} ${y}h${dir*17}`)+circ(x+dir*35,y)+
  txt(x+dir*10,y+5,'H',mid+' font-size="14"')+txt(x+dir*66,y+5,labels[label],dir===1?'font-weight="700"':'text-anchor="end" font-weight="700"');
 const rail=(q,y,x,dir)=>{
  const l=x-62,r=x+62,edge=x+dir*110;
  const branches=[l,r].map((bx,i)=>{
   const a=mos['m'+q+'m'+(i+1)+'a'],b=mos['m'+q+'m'+(i+1)+'b'];
   return path(`M${bx} 115v24 m0 54v8 m0 54v25`)+dev(bx,166,a)+dev(bx,228,b)+dot(bx,115);
  }).join('');
  return path(`M${x} 56V68 m0 54v-7 M${l} 115H${r} M${x+dir*62} 115H${edge} M${l} 280H${r}`)+
   dev(x,95,mos['m'+q+'p'],true)+dot(x,115)+branches+inverter(edge,115,dir,y)+
   txt(x+18,109,labels[q],'font-weight="700"');
 };
 const g=one?rail('q','y',220,1)+path('M158 56h124 M220 280v16 m-12 0h24 m-20 5h16 m-12 5h8')+txt(220,52,'VDD',mid):
  rail('ql','yl',208,-1)+rail('qh','yh',512,1)+path('M208 56h304 M270 280H450 M360 280v16 m-12 0h24 m-20 5h16 m-12 5h8')+
  dot(270,280)+dot(450,280)+txt(360,52,'VDD',mid);
 return est(width,351,one?'單軌 Domino，多工器反相器前後與兩條放電路徑':'雙軌 Domino、獨立預充、兩組放電路徑')+
  txt(20,28,'圖 8.47｜'+(one?'單軌 Domino':'雙軌 Domino'),'font-weight="700"')+g+
  txt(20,335,'同名 φ 接同一個時脈；原圖沒有底部時脈開關。','font-size="15"')+'</svg>';
}
export function domino847WaveSvg(p,result){
 const kind=stable(p),dual=kind==='dual';
 const order=dual?['phi','s','sb','a','ab','b','bb','ql','qh','yl','yh']:['phi','s','sb','a','b','q','y'];
 if(result?.deck!==compileMos(p)) throw Error('Fig.8.47 waveform does not match this project deck.');
 const t=result.raw.t, ts=Array.from(t,x=>x*1e9);
 const traces=new Map(result.raw.traces.map(q=>[q.name,q.values]));
 if(ts.length<2||Math.abs(ts.at(-1)-6)>.001||order.some(n=>traces.get('v('+n+')')?.length!==ts.length))
  throw Error('Missing original Fig.8.47 phase or electrode traces');
 const width=700,L=67,R=680,T=81,h=33,H=T+order.length*h+55, x=n=>L+(R-L)*n/6;
 const marks=[['預充',phases.precharge],['等待資料',1.10],['評估',phases.evaluate],['重新預充',phases.reset]];
 const rows=order.map((n,i)=>{
  const base=T+i*h+24,v=traces.get('v('+n+')'),color=n.startsWith('q')?RAW:n.startsWith('y')?OUT:INK;
  return txt(L-10,base-7,labels[n],'text-anchor="end" font-weight="700"')+path(`M${L} ${base}H${R}`,'#ccdad4',1)+
   `<polyline fill="none" stroke="${color}" stroke-width="2" points="`+
   ts.map((ns,j)=>`${x(ns).toFixed(2)},${(base-14*v[j]/1.8).toFixed(2)}`).join(' ')+'"/>';
 }).join('');
 const band=(a,b,c)=>`<rect x="${x(a)}" y="65" width="${x(b)-x(a)}" height="${H-107}" fill="${c}"/>`;
 const marker=marks.map(([label,ns],i)=>{
  const xx=x(ns),y=i===1?62:47;
  return `<path d="M${xx} 65V${H-42}" fill="none" stroke="#899b94" stroke-width="1" stroke-dasharray="4 4"/>`+
   txt(i===3?xx-2:xx,y,label,(i===3?'text-anchor="end"':mid)+' font-size="13"');
 }).join('');
 return est(width,H,dual?'雙軌 Domino 實際模擬波形：等待期間兩輸出低，評估時只有一軌變高':'單軌 Domino 實際模擬波形：先預充再選路')+
  txt(20,26,'同一份電路的 ngspice 波形（0–1.8 V）','font-weight="700"')+band(0,1,'#eaf4ff')+band(1.02,5,'#fff5e7')+band(5.02,6,'#eaf4ff')+
  marker+rows+path(`M${L} ${H-42}H${R}`)+Array.from({length:7},(_,n)=>txt(x(n),H-20,String(n),mid+' font-size="14"')).join('')+
  txt(40,H-20,'ns','font-size="14"')+'</svg>';
}
