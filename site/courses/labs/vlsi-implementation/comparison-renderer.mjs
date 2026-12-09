import {build,evalAdder,figureData} from './adderroutes-browser.mjs';
export const stimulus={a:14,b:3,cin:0};
const bits=(n,w)=>n.toString(2).padStart(w,'0');
export function render(kind,mode) {
 if(!['gate-array','fpga'].includes(kind)||!['ripple','expanded'].includes(mode))throw Error('Unknown preset');
 const model=build(kind,mode);
 const {a,b,cin}=stimulus, result=evalAdder(model,a,b,cin);
 const branches=figureData(model), fanout=model.wire.filter(e=>e.x==='C2'&&e.on);
 const node=(x,y,label)=>`<rect x="${x}" y="${y}" width="62" height="28" rx="4" fill="#edf4f8" stroke="#325466"/><text x="${x+31}" y="${y+19}" text-anchor="middle">${label}</text>`;
 const line=(d,on)=>`<path d="${d}" fill="none" stroke="${on?'#164659':'#677982'}" stroke-width="${on?'4':'2'}"${on?'':' stroke-dasharray="5 4"'}/>`;
 const t=(x,y,s)=>`<text x="${x}" y="${y}">${s}</text>`;
 const gate=kind==='gate-array';
 const pathRows=['R2','L2'].map((src,i)=>{
  const y=116+i*56,b=branches.find(e=>e.source===src), on=b&&b.label!=='disabled';
  return node(13,y-14,src)+t(17,y+29,i?'展開進位':'逐級進位')+
  (b?line(`M75 ${y} H151 L184 144`,on)+t(84,y-10,gate?'金屬已製作':on?'路徑啟用':'路徑停用'):t(84,y-10,'此處無金屬連線'));
 }).join('');
 const outputs=fanout.map((e,i)=>{
  const y=116+i*56;
  return line(`M246 144 H265 L281 ${y}`,true)+node(281,y-14,e.n);
 }).join('');
 const name=gate?'閘陣列：固定元件，改製造時的金屬':'FPGA：固定布線，改開關設定';
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" lang="zh-Hant" viewBox="0 0 356 244" role="img" aria-label="${name}"><title>${name}</title><rect width="356" height="244" fill="white"/><g fill="#142e39" font-family="system-ui,sans-serif" font-size="13">${t(13,23,name)}${t(13,48,`A[3:0]=${bits(a,4)}　B[3:0]=${bits(b,4)}　C0=${cin}`)}${t(13,71,`C4:S[3:0]=${bits(result,5)}₂（${result}）`)}${pathRows}${node(184,130,'C2')}${outputs}${t(13,228,'只展開 C2 接線；完整四位元網表在 JSON。')}</g></svg>`;
 return {svg,data:{model,stimulus,result,branches,fanout}};
}