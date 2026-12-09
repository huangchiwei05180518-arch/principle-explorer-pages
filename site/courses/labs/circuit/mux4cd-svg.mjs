import {poles,splitGraph,keeperGraph,stateOf} from './mux4cd-model.mjs';
const names={a:'A',ab:'Ā',b:'B',bb:'B̄'};
const ink='#28463f', orange='#963f1b', feedback='#704382';
const text=(x,y,s,o='')=>`<text x="${x}" y="${y}" ${o}>${s}</text>`;
const line=(d,c=ink,w=2)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const dot=(x,y,c=ink)=>`<circle cx="${x}" cy="${y}" r="3.8" fill="${c}"/>`;
const bubble=(x,y,c)=>`<circle cx="${x}" cy="${y}" r="3.8" fill="#f9faf5" stroke="${c}" stroke-width="2"/>`;
function shell(h,title,desc,b){
 return `<svg xmlns="http://www.w3.org/2000/svg" width="650" height="${h}" viewBox="0 0 650 ${h}" role="img" aria-label="${desc}" font-family="system-ui,sans-serif" font-size="17" fill="${ink}"><title>${title}</title><desc>${desc}</desc><rect width="650" height="${h}" rx="8" fill="#f9faf5"/>${text(14,26,title,'font-size="20" font-weight="700"')}${b}</svg>`;
}
const mos=(x,y,q,c)=>line(`M${x-25} ${y}h9v8h32v-8h9 M${x-16} ${y-7}h32 M${x} ${y-(q.model==='PDEV'?15:7)}v-${q.model==='PDEV'?8:16}`,c)+
 (q.model==='PDEV'?bubble(x,y-11,c):'')+text(x,y-27,names[q.g],'text-anchor="middle" font-size="15"');
export function splitSvg(config){
 const g=splitGraph(config), state=config?stateOf(config):null;
 const rows=poles.map(({pin,mid},i)=>{
  const y=87+i*120, c=state?.selected===pin?orange:ink;
  const branches=['p','n'].map((k,j)=>{
   const cy=y+j*48,parts=[1,2].map(p=>g.parts.find(t=>t.id==='m'+pin+k+p));
   const between=parts[0].d, expected=mid+(k==='p'?'p':'');
   if(between!==expected||parts[1].s!==expected)throw Error('split midpoint model and figure disagree');
   return line(`M92 ${cy}H155 M205 ${cy}H365 M415 ${cy}H501`,c)+mos(180,cy,parts[0],c)+mos(390,cy,parts[1],c)+
    dot(285,cy,c)+text(300,cy+18,mid.toUpperCase()+'-'+k.toUpperCase(),'font-size="13"');
  });
  return line(`M57 ${y+24}H92 M92 ${y}v48 M501 ${y}v48`,c)+dot(92,y+24,c)+dot(501,y+24,c)+text(23,y+30,pin.toUpperCase())+branches.join('');
 }).join('');
 return shell(565,'(c) PMOS／NMOS 的兩條串聯路徑','每列 P 端和 F 端共用，P 與 N 的中點分開。',line('M501 87V495 M501 270h60')+dot(501,270)+text(569,276,'F')+rows+
 text(14,548,'同列的 P、N 中點各自獨立；只在資料端與 F 相接。','font-size="15"'));
}
export function keeperSvg(added=true){
 const g=keeperGraph(added), kept=g.parts.find(p=>p.id==='mkeep');
 if(added&&(!kept||kept.d!=='f'||kept.g!=='fb'||kept.s!=='vdd'||g.parts.find(p=>p.id==='mfn')?.g!=='f'))throw Error('feedback model and figure disagree');
 const rows=poles.map(({pin},i)=>{
  const y=139+i*74,ns=[1,2].map(j=>g.parts.find(q=>q.id==='m'+pin+'n'+j));
  return line(`M62 ${y}H130 M180 ${y}H280 M330 ${y}H422`)+text(23,y+5,pin.toUpperCase())+mos(155,y,ns[0],ink)+mos(305,y,ns[1],ink)+dot(422,y);
 }).join('');
 const inv=added?line('M422 270h43 M465 255v30l43 -15z M517 270h91 M591 270V87H535',feedback)+bubble(512,270,feedback)+dot(591,270,feedback)+text(613,276,'F̄','fill="'+feedback+'"')+
  line('M478 42h28 M492 42V56 M492 72V139H422',ink)+
  line('M492 56h8v16h-8 M508 56v16 M535 64h-23',feedback)+bubble(512,64,feedback)+
  line('M535 64v23',feedback)+text(516,45,'VDD','font-size="15"')+text(506,118,'回授 PMOS','font-size="14" fill="'+feedback+'"'):'';
 return shell(427,added?'(d) NMOS 支路與回授上拉':'同一個 NMOS 網路，不加回授上拉',added?'四條 NMOS 支路都接到 F；F 反相得到 F̄，接上拉 PMOS 的閘極。':'四條 NMOS 支路都接到 F。',line('M422 139V361 M422 240h47')+dot(422,240)+text(475,246,'F')+inv+(added?dot(422,270):'')+rows+
 text(14,410,added?'F 升高後，F̄ 變低，上拉 PMOS 才開啟。':'移除的只有 F 的回授上拉與讀取反相器。','font-size="15"'));
}
export function keeperWave(data0,data1){
 const hx=370, sx=ns=>66+ns/7*533, sy=v=>125-v*42;
 const known=['v(p4)','v(ab)','v(a)','v(f)','v(fb)'];
 const labels=['P4','Ā','A','F','F̄'];
 let s='';
 for(let i=0;i<known.length;i++){
  const base=sy(0)+i*44;
  if(i===0)s+=`<rect x="${sx(2.05)}" y="46" width="${sx(4)-sx(2.05)}" height="264" fill="#f3ead0"/>`;
  s+=text(18,base-13,labels[i])+line(`M66 ${base}H599`,'#a6b8ac',1);
  const render=(result,c,dashed)=>{
   const values=result.traces.find(t=>t.name===known[i])?.values;
   if(!values)throw Error('Missing waveform '+known[i]);
   const stride=Math.max(1,Math.floor(result.t.length/750)), pts=[];
   for(let j=0;j<values.length;j+=stride)pts.push(sx(result.t[j]*1e9).toFixed(2)+','+(base-values[j]*18).toFixed(2));
   return `<polyline points="${pts.join(' ')}" stroke="${c}" stroke-width="2.2" ${dashed?'stroke-dasharray="6 3"':''} fill="none"/>`;
  };
  s+=render(data1,i>=3?feedback:ink,false);
  if(i===3)s+=render(data0,orange,true);
 }
 for(let i=0;i<=7;i++)s+=text(sx(i)-4,323,i,'font-size="13"');
 s+=text(617,323,'ns','font-size="13"')+text(15,349,'F：紫實線加上拉；橘虛線未加。每列電位範圍 0–1.8 V。','font-size="15"');
 return shell(hx,'示例：先送高，暫時切離，再送低','化約模擬圖：可比較 F 有無回授上拉，以及 F̄。淺色背景為刻意關斷兩側選擇的期間。',s);
}
