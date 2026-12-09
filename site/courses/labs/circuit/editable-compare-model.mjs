import { deck as originalDeck, cases, mos, probes } from '../cmos/footed-unfooted/model.mjs';
const nets=['0','vf','vu','clk','a','yf','yu','nf'];
export const NETWORKS=Object.freeze(nets.slice());
export const newBoard=()=>cases.flatMap(c=>mos(c).map(([id,d,g,s,b,kind])=>({id,d,g,s,b,kind})));
const pinKeys=['d','g','s','b'];
export function makeDeck(board, load=12){
 if(!Array.isArray(board)||!Number.isFinite(load)||load<1||load>200)throw Error('負載須為 1 至 200 fF。');
 const defaults=newBoard();if(board.length!==defaults.length)throw Error('比較範本有五顆電晶體。');
 const map=new Map();
 for(const [i,row] of board.entries()){
  const o=defaults[i];
  if(row.id!==o.id||row.kind!==o.kind||pinKeys.some(k=>!nets.includes(row[k])))throw Error('接腳不在允許的網路中。');
  if(row.b!==(row.kind==='PDEV'?o.b:'0'))throw Error('請保留原本的基體接法：PMOS 接該側電源，NMOS 接地。');
  const line=r=>[r.id,...pinKeys.map(k=>r[k]),r.kind].join(' ');
  map.set(line(o),line(row));
 }
 return originalDeck().split('\n').map(l=>{
  if(l.startsWith('Cfoot ')||l.startsWith('Copen '))return l.replace(/12f$/,load+'f');
  const wi=l.indexOf(' W=');return wi<0?l:(map.get(l.slice(0,wi))??l.slice(0,wi))+l.slice(wi);
 }).join('\n');
}
export function readComparison(wave){
 const keys=['time','v(clk)','v(a)','v(yf)','v(yu)','i(vf)','i(vu)'];
 const [t,...arr]=keys.map(k=>wave.data.find(x=>x.name.toLowerCase()===k)?.values);
 if(!t?.length||arr.some(s=>s?.length!==t.length))throw Error('模擬沒有回傳完整波形。');
 const series=arr.map((s,i)=>Array.from(s,v=>i<4?v:-v*1e6));
 const samples=probes.map(([n,stage])=>{const j=t.findIndex(v=>v>=n*1e-9);if(j<0)throw Error('缺少原範例的取樣點。');return {stage,ns:t[j]*1e9,v:series.map(s=>s[j])};});
 return {t,series,samples};
}
export function csvOf({t,series}){
 return ['time_ns,phi_V,A_V,Y_left_V,Y_right_V,I_left_uA,I_right_uA',...Array.from(t,(x,j)=>[x*1e9,...series.map(s=>s[j])].join(','))].join('\n')+'\n';
}
