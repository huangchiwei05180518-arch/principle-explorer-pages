import {modelOf} from "./transistor-view.mjs?v=cmos-layout-1";
import {escape as esc} from "../../../vlsi-test/circuit-editor/schematic.mjs";

const ink="#203c37", bg="#f7fbf9", oxide="#eeb153", poly="#b54564", metal="#476985", well="#dce7fa", pDiff="#9bd2b9", nDiff="#94c3ed";
const X={s:154,g:276,d:398}; // Shared physical alignment for top and section.
const y={p:75,n:157};
export function inverterLayout(project,id){
 const gate=project.nodes.find(n=>n.id===id);
 if(gate?.type!=="NOT")throw Error("目前只支援反相器；請先在電晶體圖選一個 NOT 閘。");
 return inverterLayoutFromBank(gate.name,modelOf(project,id));
}
export function inverterLayoutFromBank(title,m){
 const p=m.p.side[0],n=m.n.side[0];
 if(m.p.side.length!==1||m.n.side.length!==1||p.g!==n.g||p.d!==n.d)throw Error("這個反相器的接線無法對應示意版圖。");
 const inputs=m.alias(p.g), output=m.alias(p.d);
 return {p,n,inputs,output,title,alias:m.alias};
}
const rect=(x,y,w,h,color,other="")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" ${other}/>`;
const l=(d,color,width=2,other="")=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" ${other}/>`;
const t=(x,y,s,attrs="")=>`<text x="${x}" y="${y}" ${attrs}>${esc(String(s))}</text>`;
const mid='text-anchor="middle"';
const contact=(x,y)=>rect(x-5,y-5,10,10,ink,'rx="1" stroke="white"');
const svg=(h,label,body)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 552 ${h}" role="group" aria-label="${esc(label)}" font-family="system-ui,sans-serif" font-size="15" fill="${ink}">${rect(0,0,552,h,bg)}${body}</svg>`;
export function topLayout(m,active){
 const gateLabel=m.inputs.length>12?m.inputs.slice(0,12)+"…":m.inputs;
 function row(k,device){
  const b=y[k], code=k==='p'?'A':'B', title=k==='p'?'PMOS':'NMOS', on=active===k;
  return `<g data-device="${device.id}">`+
   rect(119,b-13,314,26,k==='p'?pDiff:nDiff,'rx="3"')+
   t(15,b+5,title,'font-weight="700"')+
   l(`M${X.s} ${b}H98`,metal,5)+l(`M${X.d} ${b}H465`,metal,5)+
   contact(X.s,b)+contact(X.d,b)+
   t(X.s,b-21,m.alias(device.s),mid)+t(X.d,b-21,m.output,mid)+
   `</g><g data-layout-cut="${k}" role="button" tabindex="0" aria-pressed="${on}" aria-label="看 ${code}–${code}′ ${title} 剖面">`+
   l(`M105 ${b}H451`,"transparent",26,'pointer-events="stroke"')+
   l(`M105 ${b}H451`,on?"#b46522":"#5d7880",on?2.5:1.6,'stroke-dasharray="6 5" pointer-events="none"')+
   rect(473,b-14,64,27,on?"#fff2d9":"#e7eff0",'rx="5"')+t(505,b+5,`${code}–${code}′`,mid+' pointer-events="none"')+'</g>';
 }
 return svg(210,"反相器俯視版圖，選一條切線",rect(87,35,451,71,well,'rx="5" stroke="#92a8ba" stroke-dasharray="5 4"')+
  t(527,49,"n 井",'text-anchor="end" font-size="13"')+
  l(`M${X.g} 22V177`,poly,11)+
  row('p',m.p)+row('n',m.n)+
  // Poly is still continuous through both rows; cut buttons keep their full hit area.
  l(`M${X.g} 22V177`,poly,11,'pointer-events="none"')+t(X.g,16,"共用閘極 "+gateLabel,mid)+
  l("M465 75V157",metal,5,'pointer-events="none"')+
  t(18,198,"井／基板接點與閘極引出接點在切線外，未畫。",'font-size="12"'));
}
export function cutSection(m,cut){
 const isP=cut==='p',dev=isP?m.p:m.n, code=isP?"A":"B", fill=isP?pDiff:nDiff, dop=isP?"p+":"n+";
 return svg(157,`${code}–${code}′ ${isP?'PMOS':'NMOS'} 剖面`,
  `<g data-device="${dev.id}" data-section="${cut}">`+
   rect(98,74,346,61,"#e6ede8",'stroke="#a2b2a8"')+(isP?rect(98,74,346,39,well,'stroke="#a2b4ca"'):"")+
   rect(98,35,346,39,"#edf1f4")+
   rect(119,74,146,16,fill)+rect(287,74,146,16,fill)+
   rect(X.g-12,70,24,4,oxide)+rect(X.g-9,48,18,22,poly)+
   [X.s,X.d].map(x=>rect(x-4,42,8,35,metal)+rect(x-12,38,24,5,metal)).join("")+
   t(X.s,28,"源極 · "+m.alias(dev.s),mid)+t(X.g,28,"閘極 · "+m.inputs,mid)+t(X.d,28,"汲極 · "+m.output,mid)+
   t(209,87,dop,mid+' font-size="12"')+t(344,87,dop,mid+' font-size="12"')+
   (isP?t(109,108,"n 井",'font-size="13"'):"")+t(109,129,"p 型基板",'font-size="13"')+
   t(470,83,code+"–"+code+"′",'font-weight="700"')+
   t(19,150,"俯視與剖面使用同一組源極、閘極、汲極的水平位置。",'font-size="12"')+"</g>");
}
