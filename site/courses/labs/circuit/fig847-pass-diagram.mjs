import {variants,project847Pass} from './fig847-pass-model.mjs';
const BG='#f7faf8', INK='#244f45', GATE='#713c77', REST='#8b491f';
const line=(d,c=INK,extra='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="2.3" ${extra}/>`;
const tx=(x,y,t,a='')=>`<text x="${x}" y="${y}" ${a}>${t}</text>`;
const dot=(x,y,c=INK)=>`<circle cx="${x}" cy="${y}" r="3.8" fill="${c}"/>`;
const bubble=(x,y,c=INK)=>`<circle cx="${x}" cy="${y}" r="4.3" fill="${BG}" stroke="${c}" stroke-width="2"/>`;
const labels={a:'A',ab:'A′',b:'B',bb:'B′',s:'S',sb:'S′',x:'X',xb:'X′',y:'Y',yb:'Y′'};
const mono='font-weight="700"';
const pins=p=>p.parts.filter(q=>q.kind==='mos').map(q=>[q.id,q.d,q.g,q.s,q.b,q.model]);
const title={eepl:'EEPL',dcvspg:'DCVSPG','cpl-restored':'CPL：加補高 PMOS','cpl-bare':'CPL：不加補高 PMOS'};
export function svgFig847Pass(project){
 const kind=project.title.split(' ').at(-1);
 if(!variants.includes(kind)||JSON.stringify(pins(project))!==JSON.stringify(pins(project847Pass(kind))))
   throw Error('原圖只支援 Fig.8.47 已核對的接腳；自組改線請用通用接腳圖。');
 const m=Object.fromEntries(project.parts.map(q=>[q.id,q])), dr=kind==='dcvspg', bare=kind==='cpl-bare', cpl=kind.startsWith('cpl'), eepl=kind==='eepl';
 const fb=m.mrx&&m.mrxb;
 const raw=(id,y)=>tx(36,y-28,labels[m[id].s],mono)+
  line(`M65 ${y-33}h40v-8h35v8h48`)+
  line(`M105 ${y-47}h35 M123 ${y-47}v-20`)+tx(123,y-74,labels[m[id].g],'text-anchor="middle"');
 const alternative=(id,y)=>tx(36,y+39,labels[m[id].s],mono)+
  line(`M65 ${y+33}h40v8h35v-8h48`)+
  line(`M105 ${y+47}h35 M123 ${y+47}v20`)+tx(123,y+85,labels[m[id].g],'text-anchor="middle"');
 const selector=(top,bottom,y,name)=>raw(top,y)+alternative(bottom,y)+line(`M188 ${y-33}v66 M188 ${y}H${dr?683:552}`)+dot(188,y)+tx(221,y-9,name,mono);
 const inverter=(id,y)=>line(`M552 ${y-18}v36l37 -18z M599 ${y}H683`)+bubble(594,y)+tx(565,y+5,'L',mono)+tx(693,y+5,labels[id],mono);
 const dash=cpl?'stroke-dasharray="6 4"':'';
 const pmos=(y,flip)=>line(`M389 ${y-18}v7h8v22h-8v7 M379 ${y-11}v22`,REST,dash)+bubble(373,y,REST)+
  (flip?line(`M389 ${y+18}v31`,REST,dash):line(`M389 ${y-18}v-29`,REST,dash));
 const gateWire1='M260 294V151H368',gateWire2='M286 104v41 q12 6 0 12 V245H368';
 const gates=line(gateWire1,GATE,dash)+`<path d="${gateWire2}" fill="none" stroke="${BG}" stroke-width="7"/>`+
  line(gateWire2,GATE,dash)+dot(260,294,GATE)+dot(286,104,GATE);
 // EEPL's two actual conduction supplies cross each other, not either gate net.
 const a='M389 169v14h54 L576 255H655v39',b='M389 227v-13h54 L576 143H655V104';
 const eeplSupply=line(a,REST)+`<path d="${b}" fill="none" stroke="${BG}" stroke-width="7"/>`+
  line(b,REST)+dot(655,294,REST)+dot(655,104,REST);
 // Supply between two pass-transistor sources; the right-hand tee is the original shared VDD node.
 const dd=line('M389 169V227 M389 198h89',REST,dash)+dot(389,198,REST)+line('M478 190v16',REST,dash)+tx(488,203,'VDD',mono+' fill="'+REST+'"');
 const feed=fb?gates+pmos(151,false)+pmos(245,true)+(eepl?eeplSupply:dd):'';
 const out=dr?tx(693,109,'Y',mono)+tx(693,299,'Y′',mono):
  inverter(m.mybp.d,104)+inverter(m.myp.d,294);
 const caption=bare?'虛線補高支路未裝；兩個 L 反相器仍保留。':eepl?'棕色：從反相器輸出補高；紫色：對側原始線控制閘極。':
  dr?'棕色：VDD 補高；沒有 L 反相器，直接讀 Y 與 Y′。':'虛線：原圖可選配的補高支路；此處已接入。';
 const rawName=dr?['','']:['X','X′'];
 return `<svg xmlns="http://www.w3.org/2000/svg" width="744" height="417" viewBox="0 0 744 417" role="img" aria-label="圖 8.47 ${title[kind]} 原始接腳，兩路互補資料" fill="${INK}" font-family="system-ui,sans-serif" font-size="18"><rect width="744" height="417" rx="8" fill="${BG}"/>`+
  tx(18,27,'圖 8.47｜'+title[kind],mono)+selector('ma','mb',104,rawName[0])+selector('mab','mbb',294,rawName[1])+
  feed+out+tx(18,402,caption,'font-size="15"')+'</svg>';
}
