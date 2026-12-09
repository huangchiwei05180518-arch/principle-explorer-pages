
(()=>{
'use strict'; const $=id=>document.getElementById(id),R=8.314;
const nfmt=n=>Number(n.toFixed(1)).toLocaleString('zh-TW');
function line(x1,y1,x2,y2,attrs=''){return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${attrs}/>`}
function text(x,y,t,attrs=''){return `<text x="${x}" y="${y}" ${attrs}>${t}</text>`}
function cp(){if(!$('cp-slider'))return;let T=+$('cp-slider').value,d=T-300,per=24*d+.005*d*d,Q=2*per,approx=48*d; $('cp-temp').value=T;
 let x=t=>70+(t-300)/200*550,y=c=>250-c/28*200;
 let s=line(70,50,70,250,'stroke="#243c36"')+line(70,250,620,250,'stroke="#243c36"');
 for(let t=300;t<=500;t+=50)s+=line(x(t),250,x(t),255,'stroke="#243c36"')+text(x(t),277,t,'text-anchor="middle"');
 for(let c of [0,12,24,28])s+=text(60,y(c)+5,c,'text-anchor="end"')+line(70,y(c),620,y(c),'stroke="#dce4e0"');
 s+=`<path d="M${x(300)} 250L${x(T)} 250L${x(T)} ${y(24+.01*d)}L${x(300)} ${y(24)}Z" fill="#a7d5c1"/><rect x="70" y="${y(24)}" width="${x(T)-70}" height="${250-y(24)}" fill="#edc0a2" opacity=".65"/>`;
 s+=line(x(300),y(24),x(500),y(26),'stroke="#126552" stroke-width="3"')+text(75,25,'C_P,m / [J/(mol·K)]')+text(600,305,'T / K','text-anchor="end"'); $('cp-plot').innerHTML=s;
 $('cp-result').innerHTML=`<div>積分：Q = <strong>${nfmt(Q)} J</strong><br>每莫耳焓差 ${nfmt(per)} J/mol</div><div>常數近似：${nfmt(approx)} J<br>低估 ${Q?((Q-approx)/Q*100).toFixed(2)+'%':'不適用（零溫升）'}</div>`;
}
function pv() {
  if (!$('pv-t')) return;
  const T = Number($('pv-t').value);
  const r = Number($('pv-r').value);
  const startV = 10;
  const endV = startV * r;
  const startT = 300;
  const du = 1.5 * R * (T - startT);
  const wa = -R * T * Math.log(r);
  const wb = -R * startT * Math.log(r);
  const qa = du - wa;
  const qb = du - wb;
  $('pv-temp').value = T;
  $('pv-ratio').value = r.toFixed(2);

  // Both axes stay fixed through every slider setting.
  const x = volume => 61 + (volume - 8) / 24 * 414;
  const y = pressure => 194 - pressure / 800 * 156;
  const p = (temp, volume) => R * temp / volume;
  const bottom = y(0);
  const left = x(8);
  const right = x(32);
  let chart = `<defs>
    <marker id="pv-green" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10" fill="#126552"/></marker>
    <marker id="pv-orange" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10" fill="#b54f0e"/></marker>
  </defs>`;
  for (const volume of [10, 15, 20, 25, 30]) {
    chart += text(x(volume), 220, volume, 'text-anchor="middle"');
    chart += line(x(volume), y(800), x(volume), bottom + 5, 'stroke="#dce4e0"');
  }
  for (const pressure of [0, 200, 400, 600, 800]) {
    chart += text(left - 8, y(pressure) + 6, pressure, 'text-anchor="end"');
    chart += line(left, y(pressure), right, y(pressure), 'stroke="#dce4e0"');
  }
  chart += line(left, y(800), left, bottom, 'stroke="#243c36"');
  chart += line(left, bottom, right, bottom, 'stroke="#243c36"');
  chart += text(15, 23, 'P (kPa)') + text(right, 242, 'V (L)', 'text-anchor="end"');

  const solid = 'stroke="#126552" stroke-width="3.5"';
  const dashed = 'stroke="#b54f0e" stroke-width="3.5" stroke-dasharray="8 5"';
  function arrow(style, marker) {
    return `${style} marker-end="url(#${marker})"`;
  }
  function isothermal(temp, style, marker) {
    if (r === 1) return '';
    const volumeAt = part => startV + (endV - startV) * part;
    const points = Array.from({ length: 65 }, (_, i) => {
      const volume = volumeAt(i / 64);
      return `${i ? 'L' : 'M'}${x(volume)} ${y(p(temp, volume))}`;
    }).join('');
    const before = volumeAt(.44);
    const after = volumeAt(.57);
    let leg = `<path d="${points}" fill="none" ${style}/>`;
    if (endV - startV >= 2) {
      leg += line(x(before), y(p(temp, before)), x(after), y(p(temp, after)), arrow(style, marker));
    }
    return leg;
  }
  function isochoric(volume, style, marker) {
    if (T === startT) return '';
    const startY = y(p(startT, volume));
    const endY = y(p(T, volume));
    let leg = line(x(volume), startY, x(volume), endY, style);
    if (startY - endY >= 22) {
      leg += line(x(volume), startY + (endY - startY) * .38,
        x(volume), startY + (endY - startY) * .58, arrow(style, marker));
    }
    return leg;
  }
  if ($('show-a').checked) {
    chart += `<g data-pv-route="a">${isochoric(startV, solid, 'pv-green')}${isothermal(T, solid, 'pv-green')}</g>`;
  }
  if ($('show-b').checked) {
    chart += `<g data-pv-route="b">${isothermal(startT, dashed, 'pv-orange')}${isochoric(endV, dashed, 'pv-orange')}</g>`;
  }
  function endpoint(volume, temp, label, offset, anchor) {
    const cx = x(volume);
    const cy = y(p(temp, volume));
    return `<circle cx="${cx}" cy="${cy}" r="4.5" fill="#243c36" stroke="white" stroke-width="1.5"/>`
      + text(cx + offset, cy - 7, label, `text-anchor="${anchor}" font-weight="700"`);
  }
  chart += T === startT && r === 1
    ? endpoint(startV, startT, 'A = B', 11, 'start')
    : endpoint(startV, startT, 'A', -11, 'end') + endpoint(endV, T, 'B', 11, 'start');
  $('pv-plot').innerHTML = chart;

  for (const [name, value] of Object.entries({
    qa, qb, wa, wb, du, 'heat-gap': qa - qb, 'balance-a': qa + wa - du, 'balance-b': qb + wb - du,
  })) {
    $('pv-' + name).textContent = nfmt(Math.abs(value) < 0.05 ? 0 : value).replace('-', '−');
  }
}
$('cp-slider')?.addEventListener('input',cp);for(let id of ['pv-t','pv-r','show-a','show-b'])$(id)?.addEventListener('input',pv);$('pv-reset')?.addEventListener('click',()=>{$('pv-t').value=600;$('pv-r').value=2;$('show-a').checked=true;$('show-b').checked=true;pv()});cp();pv();
})();
