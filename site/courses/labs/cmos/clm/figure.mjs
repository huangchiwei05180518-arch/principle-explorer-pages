// Candidate native Lab renderer. The only drawing primitives come from the existing Lab svg.mjs.
export function lambdaData(sim){
  const c=Object.fromEntries(sim.variableNames.map((key,i)=>[key.toLowerCase(),sim.data[i].values]));
  return {x:c["v(d)"],ideal:c["i(videal)"],clm:c["i(vclm)"]};
}
export const lambdaCsv=({x,ideal,clm})=>"VDS_V,ID_ideal_A,ID_CLM_A\n"+x.map((v,i)=>[v,ideal[i],clm[i]].join(",")).join("\n")+"\n";
export function lambdaFigure({x,ideal,clm},{svg,label,wire}){
  const X=v=>55+(v-.45)*226/1.35, Y=m=>153-(m-60)*111/8;
  const left=55,right=281;
  const title="兩組固定閘壓的 NMOS，絕對電流在飽和區的比較";
  let b=label(18,19,"汲極電流（µA）",'font-weight="bold"')
    +wire("M55 42V153H281");
  for(const u of [60,62,64,66,68]){
    b+=wire(`M${left} ${Y(u)}H${right}`,"#82969d",'opacity=".42"')
      +label(46,Y(u)+4,u,'text-anchor="end"');
  }
  for(const v of [.45,.9,1.35,1.8]){
    b+=wire(`M${X(v)} 153v4`)
      +label(X(v),173,String(v),'text-anchor="middle"');
  }
  b+=label(289,194,"汲源電壓（V）",'text-anchor="end"')
    +wire("M18 217H48","#0b7164",'stroke-dasharray="5 3"')
    +label(55,221,"λ＝0")
    +wire("M136 217H166","#a14c2a")
    +label(173,221,"λ＝0.04 V⁻¹")
    +label(18,248,"僅放大飽和區；兩組閘壓同為 0.90 V");
  function curve(series,ink,dash){
    const pts=x.map((v,i)=>[v,series[i]*1e6]).filter(([v])=>v>=.45-1e-10);
    return wire(pts.map(([v,i],k)=>`${k?"L":"M"}${X(v).toFixed(2)} ${Y(i).toFixed(2)}`).join(" "),ink,dash);
  }
  const lines=curve(ideal,"#0b7164",'stroke-dasharray="5 3"')+curve(clm,"#a14c2a","");
  return svg(304,260,title,b+lines);
}

export function lambdaSection({svg,label,wire}){
 const t='NMOS 剖面：源極和基體接地，逆偏汲極空乏區縮短有效通道';
 const box=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" stroke="#385451"/>`;
 const dim=(a,b,y,name)=>wire(`M${a} ${y-5}v10 M${a} ${y}H${b} M${b} ${y-5}v10`)+label((a+b)/2,y-9,name,'text-anchor="middle"');
 return svg(304,253,t,
 label(12,20,'NMOS 剖面示意（不按比例）','font-weight="bold"')+
 label(24,43,'B＝S＝0 V')+label(286,43,'D：VDB > 0','text-anchor="end"')+
 box(22,91,266,76,'#f4e4d1')+box(32,91,21,22,'#e5a9a2')+box(58,91,39,28,'#94cbbc')+box(219,91,43,28,'#94cbbc')+box(97,82,122,9,'#a5c9e1')+box(105,67,107,15,'#df984e')+
 label(157,60,'G 閘極','text-anchor="middle"')+wire('M42 91V54H78V91 M240 91V54')+
 '<path d="M174 96Q180 130 214 134Q245 143 273 117L273 96H262V119H219V96Z" fill="#d9e9f4" stroke="#547c99" stroke-width="1.2" stroke-dasharray="3 2"/>'+
 wire('M97 96H174','#0b7164')+label(37,106,'p⁺')+label(67,109,'n⁺')+label(227,109,'n⁺')+
 label(34,149,'p 型基體')+label(184,152,'汲極側空乏區')+dim(97,219,193,'L（原通道）')+dim(97,174,226,'L_eff')+dim(174,219,226,'L_d'));
}
