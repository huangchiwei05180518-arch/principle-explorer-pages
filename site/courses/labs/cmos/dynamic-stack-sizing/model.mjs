export const V=1.8,L=.18, end=8, clockEdge=2, control='G 缺一路';
export const indices=[6,5,4,3,2,1,0];
const base=[1,1,1,1,1,1,1], tapered=[.4,.6,.8,1,1.2,1.4,1.6];
export const widths=k=>k==='A'?[...base]:[...tapered];
export function deck(k){
 if(!['A','G',control].includes(k))throw Error('未知比較組');
 const w=widths(k), lines=[
  'Jou A5 p5-24 educational clocked stack: '+(k===control?'G_CONTROL':k),
  'VSUP VDD 0 1.8',
  'VCK CK 0 PULSE(0 1.8 2n 80p 80p 10n 30n)',
  ...indices.slice(0,-1).map(i=>'VI'+i+' I'+i+' 0 '+(k===control&&i===3?0:1.8)),
  'MPPRE X CK VDD VDD PDEV L=0.18u W=2u',
  ...indices.map((i,j)=>'MN'+i+' '+(i===6?'X':'N'+i)+' '+(i===0?'CK':'I'+i)+' '+(i===0?'0':'N'+(i-1))+' 0 NDEV L=0.18u W='+w[j]+'u'),
  'MPO Y X VDD VDD PDEV L=0.18u W=2u',
  'MNO Y X 0 0 NDEV L=0.18u W=1u',
  'CX X 0 12f',
  ...indices.slice(1).map(i=>'CN'+i+' N'+i+' 0 4f'),
  'CY Y 0 20f',
  '.model PDEV PMOS (LEVEL=1 VTO=-0.45 KP=55u LAMBDA=0.04)',
  '.model NDEV NMOS (LEVEL=1 VTO=0.45 KP=110u LAMBDA=0.04 GAMMA=0.45 PHI=0.7)',
  '.temp 25',
  '.tran 5p 8n 0 5p',
  '.save v(ck) v(x) v(y) v(i3)',
  '.end'
 ];return lines.join('\n')+'\n';
}
export const channels=['CK','X','Y','I3'];
export function waveform(r){
 const get=k=>r.data.find(t=>t.name.toLowerCase()===k)?.values;
 const t=get('time'),v=Object.fromEntries(channels.map(k=>[k,get('v('+k.toLowerCase()+')')]));
 if(!t?.length||!Object.values(v).every(a=>a?.length===t.length))throw Error('波形缺資料');
 return {t,v};
}
export function crossing({t,v},key,level,after=0){
 const a=v[key];for(let i=1;i<a.length;i++)if(t[i]>=after&&a[i-1]<level&&a[i]>=level){const t0=t[i-1]+(level-a[i-1])/(a[i]-a[i-1])*(t[i]-t[i-1]);if(t0>=after)return t0}return null;
}
export function metrics(w){
 const c=crossing(w,'CK',V*.5), y=crossing(w,'Y',V*.5,c??0),l=crossing(w,'Y',V*.1,c??0),h=crossing(w,'Y',V*.9,c??0);
 return {ck:c===null?null:c*1e9,y:y===null?null:y*1e9,delay:c===null||y===null?null:(y-c)*1e9,rise:l===null||h===null?null:(h-l)*1e9,X0:w.v.X[0],Y0:w.v.Y[0],Xend:w.v.X.at(-1),Yend:w.v.Y.at(-1)};
}
export function toCsv({t,v}){return [['time_s',...channels.map(x=>x+'_V')],...Array.from(t,(s,i)=>[s,...channels.map(x=>v[x][i])])].map(r=>r.join(',')).join('\n')+'\n'}
