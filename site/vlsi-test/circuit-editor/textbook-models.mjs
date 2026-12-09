const text=(x,y,s,attrs='')=>`<text x="${x}" y="${y}" font-size="17" ${attrs}>${s}</text>`;
const mid=(x,y,s,attrs='')=>text(x,y,s,'text-anchor="middle" '+attrs);
const line=(d,extra='')=>`<path d="${d}" fill="none" stroke="#27343d" stroke-width="1.5" ${extra}/>`;

export function parallelMisr(streams) {
  if(streams.length!==4||streams.some(s=>!/^[01]{1,8}$/.test(s)||s.length!==streams[0].length)) throw Error('請填四組同長的二進位序列，每組 1 至 8 位。');
  let q=[0,0,0,0];
  const trace=[{q,inputs:null}];
  for(let i=streams[0].length-1;i>=0;i--) {
    const inputs=streams.map(s=>Number(s[i]));
    const [a,b,c,d]=q;
    q=[inputs[0]^d,inputs[1]^a,inputs[2]^b,inputs[3]^c^d];
    trace.push({q,inputs});
  }
  return trace;
}
function misrFigure(trace,index) {
  let out=text(15,20,'Parallel input signature register');
  const positions=[103,216,329,442];
  out+=line('M510 105H528V34H42V105H89','marker-end="url(#misr-arrow)"');
  out+=line('M419 34V91','marker-end="url(#misr-arrow)"');
  out+=`<circle cx="419" cy="34" r="3" fill="#27343d"/>`;
  for(const [i,x] of positions.entries()) {
    const value=trace[index].inputs?.[i]??'–';
    out+=mid(x,59,`I${i}=${value}`)+line(`M${x} 64V91`,'marker-end="url(#misr-arrow)"');
    out+=line(`M${x+13} 105H${x+28}`,'marker-end="url(#misr-arrow)"');
    if(i<3) out+=line(`M${x+68} 105H${positions[i+1]-(i===2?35:14)}`,'marker-end="url(#misr-arrow)"');
    out+=`<circle cx="${x}" cy="105" r="13" fill="#ffdf7f" stroke="#27343d"/>`+mid(x,110,'+');
    out+=`<rect x="${x+29}" y="88" width="39" height="35" fill="#b4d5eb" stroke="#27343d"/>`+
      mid(x+48,111,'Q'+i)+mid(x+48,143,trace[index].q[i],'font-weight="bold"');
  }
  out+=`<circle cx="419" cy="105" r="10" fill="#ffdf7f" stroke="#27343d"/>`+mid(419,110,'+');
  const x0=72,w=Math.min(59,473/trace.length);
  out+=`<rect x="15" y="158" width="${57+w*trace.length}" height="27" fill="#bfe5e3"/>`;
  out+=text(22,177,'Clock')+text(22,207,'I0–I3')+text(22,237,'Q0–Q3');
  trace.forEach((step,i)=>{
    const x=x0+i*w;
    if(i===index) out+=`<rect x="${x}" y="158" width="${w}" height="86" fill="#f9e4a8"/>`;
    out+=line(`M${x} 158v86`,'opacity=".25"')+mid(x+w/2,177,i);
    if(i<=index) out+=mid(x+w/2,207,step.inputs?.join('')??'—')+mid(x+w/2,237,step.q.join(''),'font-weight="bold"');
  });
  return '<defs><marker id="misr-arrow" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#27343d"/></marker></defs>'+out;
}
export const misrLab={id:'misr',title:'平行輸入 MISR 簽章',fields:['010110','010111','010110','011011'].map((value,i)=>({
  id:'i'+i,label:'I'+i+' 位元序列（右端先進）',value,maxLength:8
})),run(config){
  const trace=parallelMisr([config.i0,config.i1,config.i2,config.i3]);
  return trace.map(({q,inputs},i)=>({
    body:misrFigure(trace,i),h:251,caption:'Parallel MISR clock '+i,
    note:i===0?'四個暫存器從 0000 開始。每拍讀四組序列各自最右邊尚未處理的位元。':
      '第 '+i+' 拍，輸入 '+inputs.join('')+'，用上一拍 Q3 做回授。'+(i===trace.length-1?'最後簽章 ':'暫存器變成 ')+q.join('')+'。'
  }));
}};
