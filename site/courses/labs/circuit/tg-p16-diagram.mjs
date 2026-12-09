import {network} from './tg-p16-model.mjs';

export function topologySvg(){
 const controls={a:'A',abar:'Ā'};
 const mos=({id,type,g},y)=>{
  const p=type==='p',dir=p?-1:1,col=p?'#934423':'#0e5e6a';
  return `<g stroke="${col}" fill="none">
    <path d="M140 ${y} H268 v${-dir*8} M380 ${y} H312 v${-dir*8}"/>
    <path d="M264 ${y-dir*8} h52 M268 ${y+dir*9} h44 M290 ${y+dir*(p?19:9)} V${y+dir*45}"/>
    ${p?`<circle cx="290" cy="${y+dir*14}" r="5"/>`:''}
    </g><text x="305" y="${y+dir*41+(p?-6:9)}" fill="${col}">${controls[g]}（${p?'PMOS':'NMOS'}）</text><text x="220" y="${y-dir*29}" fill="${col}">${id}</text>`;
 };
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 258" role="img" aria-labelledby="tg-title tg-desc" font-family="system-ui, sans-serif" font-size="20">
  <title id="tg-title">傳輸閘：B 與 B′ 之間並聯 PMOS 和 NMOS</title><desc id="tg-desc">B 和 B′ 各接到兩顆電晶體的一端。A 接下方 NMOS 的閘極，Ā 接上方 PMOS 的閘極。圖省略基體線。</desc>
  <rect width="520" height="258" fill="#fbfaf6" rx="12"/>
  <path d="M85 124 H140 M140 73V180 M380 73V180 M380 124 H435" fill="none" stroke="#263a38" stroke-width="3"/>
  <g stroke-width="3">
  ${mos(network.find(d=>d.type==='p'),73)}
  ${mos(network.find(d=>d.type==='n'),180)}
  </g>
  <g fill="#263a38"><circle cx="140" cy="124" r="5"/><circle cx="380" cy="124" r="5"/>
    <text x="60" y="131">B</text><text x="448" y="131">B′</text>
    <text x="16" y="246" font-size="16">基體：NMOS 接地；PMOS 接 VDD（圖中省略線）</text></g>
  </svg>`;
}
export function waveSvg(w){
 const x=ns=>66+ns*(416/7),y=v=>161-v*(117/1.8);
 const traces=[['b','B','#0e5e6a',''],['bp','B′','#994621','6 4']];
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 237" role="img" aria-labelledby="tg-wave-title" font-family="system-ui, sans-serif" font-size="18">
  <title id="tg-wave-title">兩個訊號端的 ngspice 模擬波形</title>
  <rect width="520" height="237" rx="12" fill="#fbfaf6"/>
  <g fill="#263a38">
   ${[0,.9,1.8].map(v=>`<path d="M66 ${y(v)} H482" stroke="#a1aaa4" stroke-dasharray="4 5"/><text x="58" y="${y(v)+6}" text-anchor="end">${v}</text>`).join('')}
   ${[0,1,2,3,4,5,6,7].map(n=>`<text x="${x(n)}" y="183" text-anchor="middle">${n}</text>`).join('')}
   <path d="M66 39 V161 H482" stroke="#263a38" fill="none"/>
   <text x="15" y="33">V</text><text x="415" y="209">時間（ns）</text>
   <path d="M${x(3)} 40V161" stroke="#748179" stroke-dasharray="2 4"/>
   <text x="${x(3)}" y="31" text-anchor="middle">3 ns</text>
   ${traces.map(([key,label,color,dash],k)=>`<polyline fill="none" stroke="${color}" stroke-width="2.4" stroke-dasharray="${dash}" points="${Array.from(w.t,(t,i)=>x(t*1e9).toFixed(2)+','+y(w[key][i]).toFixed(2)).join(' ')}"/>
    <path d="M${72+k*86} 213 h31" stroke="${color}" stroke-width="2.4" stroke-dasharray="${dash}"/><text x="${110+k*86}" y="220">${label}</text>`).join('')}
  </g>
 </svg>`;
}
