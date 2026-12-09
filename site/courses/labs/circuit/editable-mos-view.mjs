import {compileMos} from './mos-transient.mjs';

const x=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=(a,b,t,extra='')=>`<text x="${a}" y="${b}" ${extra}>${x(t)}</text>`;
const color={vdd:'#9c3c41',ground:'#414950',clock:'#584397',input:'#72541d',output:'#176655',inside:'#28596e'};
const netColors={vf:color.vdd,vu:color.vdd,clk:color.clock,a:color.input,yf:color.output,yu:color.output,'0':color.ground};
const netText={vf:'Vf',vu:'Vu',clk:'φ',a:'A',yf:'Y 左',yu:'Y 右','0':'GND'};
const pins=['d','g','s','b'];
const c=n=>netColors[n]||color.inside;
const label=n=>netText[n]||n;
const flavor=p=>p.model==='PDEV'?'PMOS':'NMOS';
function chip(n,a,b,sel){
 const active=sel===n;
 return `<rect x="${a}" y="${b-16}" width="48" height="22" rx="5" fill="${active?'#ffebaa':'#f0f4f0'}" stroke="${active?'#926515':c(n)}" stroke-width="${active?2:1}"/>`+
 text(a+24,b-1,label(n),'text-anchor="middle" font-size="12" fill="'+c(n)+'"');
}
function row(p,a,b,sel){
 const active=pins.some(k=>p[k]===sel);
 const bg=active?'#fff8df':'#fffdf7';
 return `<rect x="${a}" y="${b}" width="254" height="76" rx="8" fill="${bg}" stroke="${active?'#987335':'#c8d5cb'}"/>`+
 text(a+9,b+19,`${p.id} · ${flavor(p)}`,'font-size="13" font-weight="650"')+
 pins.map((pin,i)=>{const px=a+12+i*60, chipY=b+65;
  return text(px+24,b+34,pin.toUpperCase(),'text-anchor="middle" font-size="11"')+
   `<path d="M${px+24} ${b+37}v12" fill="none" stroke="${c(p[pin])}" stroke-width="${sel===p[pin]?3:1.4}"/>`+chip(p[pin],px,chipY,sel);
 }).join('');
}
const known=(p,id,d,g,s,b,m)=>p?.id===id&&p.d===d&&p.g===g&&p.s===s&&p.b===b&&p.model===m;
function standard(project){
 const m=new Map(project.parts.filter(p=>p.kind==='mos').map(p=>[p.id,p]));
 if(m.size<4||m.size>6)return false;
 return ['foot','open'].every((suffix,i)=>{
  const out=i?'yu':'yf',v=i?'vu':'vf',t=i?'nr':'nf';
  const f=m.get('MF'+suffix);
  return known(m.get('MP'+suffix),'MP'+suffix,out,'clk',v,v,'PDEV')&&
   known(m.get('MN'+suffix),'MN'+suffix,out,'a',f?t:'0','0','NDEV')&&
   (!f||known(f,'MF'+suffix,t,'clk','0','0','NDEV'));
 })&&[...m.keys()].every(k=>/^(?:MP|MN|MF)(?:foot|open)$/.test(k));
}
function conventional(project,sel){
 const data=Object.fromEntries(project.parts.filter(p=>p.kind==='mos').map(p=>[p.id,p]));
 const dev=(xx,yy,p)=>{
  const pm=p.model==='PDEV';
  const gate=xx-17;
  return `<path d="M${xx} ${yy-18}v12h-8v12h8v12" stroke="#344d44" stroke-width="1.7" fill="none"/>
   <path d="M${xx-16} ${yy-6}v12m-14 -6h${pm?7:14}" stroke="${c(p.g)}" stroke-width="${sel===p.g?3:1.7}" fill="none"/>`+
   (pm?`<circle cx="${xx-20}" cy="${yy}" r="3.5" fill="none" stroke="${c(p.g)}"/>`:'')+
   text(gate-18,yy+4,label(p.g),'text-anchor="end" font-size="12"')+
   text(xx-69,yy+4,p.id,'text-anchor="end" font-size="12"');
 };
 const wire=(d,n)=>`<path d="${d}" fill="none" stroke="${c(n)}" stroke-width="${sel===n?4:2}"/>`;
 return ['foot','open'].map((s,i)=>{
  const xx=142+i*271,v=i?'vu':'vf',out=i?'yu':'yf',tail=i?'nr':'nf';
  const f=data['MF'+s];
  return text(xx,25,i?'右側':'左側','text-anchor="middle" font-size="15" font-weight="700"')+
  text(xx,44,label(v)+'（1.8 V）','text-anchor="middle" font-size="12"')+wire(`M${xx} 48v16`,v)+
  dev(xx,82,data['MP'+s])+wire(`M${xx} 100v37m0 -18h48`,out)+
  `<circle cx="${xx}" cy="119" r="3.4" fill="${c(out)}"/>`+
  text(xx+53,123,label(out),'font-size="13"')+dev(xx,155,data['MN'+s])+
  (f?wire(`M${xx} 173v13`,tail)+dev(xx,204,f)+wire(`M${xx} 222v10`,'0')+
    text(xx+10,185,label(tail),'font-size="11" fill="'+c(tail)+'"'):
    wire(`M${xx} 173v59`,'0'))+
  wire(`M${xx-11} 232h22m-18 4h14m-11 4h8`,'0')+
  text(xx,259,f?'有時脈底部開關':'無底部開關','text-anchor="middle" font-size="13"');
 }).join('');
}
export function showMosSvg(project,selected=''){
 compileMos(project);
 const devices=project.parts.filter(p=>p.kind==='mos');
 const recognized=standard(project);
 const h=recognized?285:55+84*Math.ceil(devices.length/2);
 const visuals=recognized?conventional(project,selected):devices.map((p,i)=>row(p,6+271*(i%2),32+84*Math.floor(i/2),selected)).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 ${h}" role="img" aria-label="目前電晶體接線；依目前 MOS 資料即時更新" font-family="system-ui,sans-serif"><rect width="540" height="${h}" rx="8" fill="#fcfbf5"/><g fill="#263936">${visuals}${text(270,h-8,recognized?'詳細基體接線與負載見下方端點表':'名相同的端點接到同一條網路','text-anchor="middle" font-size="11"')}</g></svg>`;
}

export function seriesForLegacy(data,probes){
 const needed=['v(clk)','v(a)','v(yf)','v(yu)','i(vf)','i(vu)'];
 const byKey=new Map(data.traces.map(t=>[t.name,t.values]));
 return {t:data.t,series:needed.map(k=>byKey.get(k)),samples:probes.map(ns=>({ns}))};
}
export function csvForMos(data){
 return ['time_ns',...data.traces.map(t=>t.name+'_'+(t.unit==='µA'?'uA':t.unit))].join(',')+'\n'+
   Array.from(data.t,(t,i)=>[t*1e9,...data.traces.map(s=>s.values[i])].join(',')).join('\n')+'\n';
}
