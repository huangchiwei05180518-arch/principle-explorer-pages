import {fig3bProject,fig3bSvg,measureFig3b} from './fig3b-model.mjs';
const stages={s:'l',sb:'r'};
export function p20SumProject(a=1,b=1,c=1){
 const raw=fig3bProject('xor',a,b,c), mos=(id,d,g,s,b,model,w)=>({id,kind:'mos',d,g,s,b,model,w,l:.18});
 const inv=Object.entries(stages).flatMap(([d,g])=>[mos('mn'+d,d,g,'0','0','NDEV',1),mos('mp'+d,d,g,'vdd','vdd','PDEV',2)]);
 const parts=[...raw.parts.filter(p=>p.kind!=='cap'),{id:'vdd',kind:'dc',p:'vdd',n:'0',v:1.8},...inv,
   ...['s','sb'].map(n=>({id:'c'+n,kind:'cap',p:n,n:'0',ff:20}))];
 return {...raw,title:'A5 p5-20 Fig4 CPL sum only',parts,nets:[...raw.nets,'vdd','s','sb'],
  probes:[...raw.probes,...['s','sb'].map(net=>({kind:'voltage',net}))]};
}
export const measureP20Sum=measureFig3b;
export function p20SumSvg(p){
 const mos=p.parts.filter(q=>q.kind==='mos');
 for(const [out,g] of Object.entries(stages)){
  if(!mos.some(x=>x.model==='NDEV'&&x.d===out&&x.g===g&&x.s==='0')||!mos.some(x=>x.model==='PDEV'&&x.d===out&&x.g===g&&x.s==='vdd'))
   throw Error('Fig.4 sum output must use the two original separate inverters');
 }
 const svg=fig3bSvg({...p,title:'A5 p5-19 Fig3b xor',parts:p.parts.filter(q=>!['mns','mps','mnsb','mpsb'].includes(q.id))});
 const append=[['S',197],['S′',483]].map(([n,x])=>`<path d="M${x} 424v39 M${x-21} 463H${x+21}L${x} 493Z M${x} 501v15" fill="none" stroke="#254b42" stroke-width="2"/><circle cx="${x}" cy="497" r="4" stroke="#254b42" stroke-width="2" fill="#f7faf8"/><text x="${x}" y="540" text-anchor="middle" font-weight="700">${n}</text>`).join('');
 return svg.replaceAll('467','556').replace('三輸入 CPL｜XOR／XNOR','CPL 全加器｜和位元支路')
  .replace('左輸出 XNOR，右輸出 XOR','兩條原始輸出各接一顆反相器，左為 S，右為 S′')
  .replace('x="197" y="450"','x="144" y="444"').replace('x="483" y="450"','x="430" y="444"')
  .replace('L：XNOR','L').replace('R：XOR','R').replace('</svg>',append+'</svg>');
}
