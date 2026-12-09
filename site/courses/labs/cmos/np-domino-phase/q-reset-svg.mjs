export function traces(r){return [r.time.map(t=>t*1e9),...r.series];}
const path=(t,values,x,y)=>t.map((v,i)=>(i?'L':'M')+x(v).toFixed(1)+' '+y(values[i]).toFixed(1)).join(' ');
const text=(x,y,s,extra='')=>`<text x="${x}" y="${y}" ${extra}>${s}</text>`;
export function waveformSVG(left,right){
  const panels=[[left,46,'無 Q'],[right,410,'有 Q']];
  const colors=['#6355a5','#a84a13','#007369','#2160a0'];
  let body=text(22,29,'兩個時鐘週期：Q 是否消除節點 ② 的殘留電荷？','font-size="18" font-weight="700"');
  for(const [a,x0,title] of panels){
    const [t,phi,,m1,n2,n3]=traces(a);
    const x=v=>x0+v*42, y=v=>249-v*91;
    body+=text(x0,55,title,'font-weight="700"');
    for(const [v,label] of [[0,'0'],[.9,'0.9'],[1.8,'1.8 V']]){
      body+=`<path d="M${x(0)} ${y(v)}H${x(7)}" stroke="#ccd9d7"/>`+text(x0+3,y(v)-3,label,'font-size="10"');
    }
    for(let n=0;n<=7;n++){
      body+=`<path d="M${x(n)} 85V249" stroke="#e1e9e7"/>`+text(x(n)-2,266,String(n),'font-size="11"');
    }
    body+=text(x(7)-10,282,'ns','font-size="11"');
    for(const [i,values] of [phi,m1,n2,n3].entries()){
      const stride=6, keep=t.map((_,j)=>j).filter(j=>j%stride===0||j===t.length-1);
      const dash=i<2?' stroke-dasharray="'+(i===0?'6 4':'3 4')+'"':'';
      body+=`<path d="${path(keep.map(j=>t[j]),keep.map(j=>values[j]),x,y)}" fill="none" stroke="${colors[i]}" stroke-width="${i<2?1.5:2.8}"${dash}/>`;
    }
    for(const ns of [1.8,4.6,6.1]){
      const sample=a.points.find(p=>p.ns===ns);
      body+=`<path d="M${x(ns)} 85V249" stroke="#586c68" stroke-dasharray="2 5"/>`;
      for(const [i,v] of [sample.n2,sample.n3].entries()) body+=`<circle cx="${x(ns)}" cy="${y(v)}" r="${i?2.5:5}" fill="${i?colors[3]:'white'}" stroke="${colors[i+2]}"/>`;
    }
  }
  ['φ（虛線）','M1 導通控制（短虛線）','節點 ②','節點 ③'].forEach((s,i)=>{const x=[42,155,356,466][i];body+=text(x,307,s,`fill="${colors[i]}" font-weight="650"`);});
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 754 325" width="754" height="325" role="img" aria-label="有無 Q 的雙週期模擬波形；無 Q 時第二輪 M1 接通使節點 2 和 3 齊到中間電位，有 Q 時兩點都維持低"><rect width="754" height="325" fill="#fff"/><g font-family="system-ui,sans-serif" font-size="13" fill="#223834">${body}</g></svg>`;
}
export const schematicSVG=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 754 239" width="754" height="239" role="img" aria-label="第 5-14 頁局部行為模型：M1 連接節點 ② 與 ③；φ 同時控制新增的 ② 接地支路 Q 和原有的 ③ 接地支路">
<rect width="754" height="239" fill="#fff"/>
<g font-family="system-ui,sans-serif" fill="#223834" font-size="16">
<text x="22" y="27" font-weight="700">比較只改一處：② 多一條由 φ 開關的接地支路</text>
<text x="27" y="70">第一輪只對 ② 充電</text><text x="27" y="92" font-size="13">其餘充電網路合成一個開關</text>
<circle cx="283" cy="64" r="10" fill="#fff" stroke="#355b57"/><text x="283" y="69" text-anchor="middle" font-size="14" font-weight="700">2</text><circle cx="554" cy="64" r="10" fill="#fff" stroke="#355b57"/><text x="554" y="69" text-anchor="middle" font-size="14" font-weight="700">3</text>
<text x="392" y="72" font-weight="700">M1</text><text x="365" y="112" font-size="13">第二輪評估才接通</text>
<text x="173" y="147" fill="#a84a13" font-weight="700">Q（由 φ 控制）</text>
<text x="650" y="141" font-size="13" font-weight="700">③ 原有放電</text><text x="650" y="160" font-size="13">由 φ 控制</text>
<text x="213" y="224" font-size="13" fill="#a84a13">比較無 Q 時，整條橘色支路拿掉。</text>
</g>
<g fill="none" stroke="#355b57" stroke-width="2" stroke-linecap="round">
<path d="M181 84H393m23 0h138m-161 0l20-13"/>
<path d="M554 84H633v66m0 19v24m0-43l10 15m-20 28h20m-16 4h12m-8 4h4"/>
<path d="M312 84v65m-12 0h24m-24 7h24m-12 0v37m-10 0h20m-16 4h12m-8 4h4"/>
<path d="M554 84v65m-12 0h24m-24 7h24m-12 0v37m-10 0h20m-16 4h12m-8 4h4"/>
</g>
<g fill="none" stroke="#a84a13" stroke-width="2" stroke-linecap="round">
<path d="M283 84v66m0 19v24m0-43l10 15m-20 28h20m-16 4h12m-8 4h4"/>
</g>
<circle cx="283" cy="84" r="4" fill="#355b57"/><circle cx="554" cy="84" r="4" fill="#355b57"/>
</svg>`;
