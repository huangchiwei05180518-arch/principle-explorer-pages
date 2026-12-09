import {rows as baseRows} from './static-source.mjs';
export const vdd=1.8, period=6;
export const bitsList=Array.from({length:16},(_,i)=>(i^(i>>1)).toString(2).padStart(4,'0')).concat('0000');
export const rows=baseRows.map(row=>row.map(([id,d,g,s,b,p])=>[id,d==='yb'?'nl':d==='y'?'nr':d,g,s,b,p]));
export const devices=[
  ['MPL','nl','phi','vdd','vdd','p'],['MPR','nr','phi','vdd','vdd','p'],
  ...rows.flat(),['MNaL','l3','a','tail','0','n'],['MNaR','r3','ab','tail','0','n'],
  ['MNfoot','tail','phi','0','0','n'],
  ['MIPL','qb','nl','vdd','vdd','p'],['MINL','qb','nl','0','0','n'],
  ['MIPR','q','nr','vdd','vdd','p'],['MINR','q','nr','0','0','n'],
];
export function grounded(bits,phi){
 const a=Object.fromEntries(['a','b','c','d'].map((k,i)=>[k,+bits[i]]));
 const edges=Object.create(null);
 for(const [id,d,g,s,,p] of devices.slice(2,17)) {
  const on=g==='phi'?phi:g.length===1?a[g]:!a[g[0]];
  if(!on)continue;
  (edges[d]??=[]).push(s);(edges[s]??=[]).push(d);
 }
 const reach=new Set(['0']),pending=['0'];
 while(pending.length)for(const other of edges[pending.pop()]??[])if(!reach.has(other)){reach.add(other);pending.push(other);}
 return [reach.has('nl'),reach.has('nr')];
}
const pwl=(xs)=>'PWL('+xs.map(([ns,bit])=>ns+'n '+(bit*vdd)).join(' ')+')';
export function makeDeck(){
 const clock=[[0,0]];
 for(let i=0;i<bitsList.length;i++){const t=i*period;clock.push([t+2,0],[t+2.05,1],[t+4.9,1],[t+4.95,0]);}
 return ['Clocked dual rail A5 p5-12; ideal complements; no keepers in original diagram',
 'VDD vdd 0 '+vdd,'Vclock phi 0 '+pwl(clock),
 ...['a','b','c','d'].flatMap((k,j)=>[false,true].map(inv=>{
  const level=b=>inv?1-(+b[j]):+b[j];
  const pts=[[0,level(bitsList[0])]];
  for(let i=1;i<bitsList.length;i++)pts.push([i*period+.4,level(bitsList[i-1])],[i*period+.45,level(bitsList[i])]);
  const node=k+(inv?'b':'');return 'V'+node+' '+node+' 0 '+pwl(pts);
 })),
 ...devices.map(([id,d,g,s,b,kind])=>[id,d,g,s,b,kind==='p'?'PDEV':'NDEV','W='+(kind==='p'?'.9u':'2.4u'),'L=.18u'].join(' ')),
 'CNL nl 0 10f','CNR nr 0 10f','CQ q 0 6f','CQB qb 0 6f',
 '.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)',
 '.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
 '.tran 8p '+(bitsList.length*period)+'n 0 8p',
 '.save v(phi) v(a) v(b) v(c) v(d) v(nl) v(nr) v(qb) v(q)','.end',''].join('\n');
}
export const traceNames=['phi','a','b','c','d','nl','nr','qb','q'];
export function analyze(wave){
 const get=n=>wave.data.find(x=>x.name.toLowerCase()===n)?.values;
 const time=get('time'),values=traceNames.map(n=>get('v('+n+')'));
 if(!time?.length||values.some(v=>v?.length!==time.length))throw Error('ngspice 未回傳完整時脈與兩軌資料。');
 const observed=bitsList.flatMap((bits,i)=>[[1.8,'預充'],[4.6,'評估'],[5.85,'回到預充']].map(([t,phase])=>{
  const j=time.findIndex(s=>s>=(i*period+t)*1e-9);
  if(j<0)throw Error('取樣點不足');
  const sample=values.map(v=>v[j]),phi=+(phase==='評估');
  const actual=sample.slice(1,5).map(v=>+(v>.9)).join('');
  if(actual!==bits||+(sample[0]>.9)!==phi)throw Error('刺激取樣不符 '+bits+' '+phase);
  const [l,r]=grounded(bits,phi),want=[+!l,+!r,+l,+r];
  if(sample.slice(5).some((v,k)=>Math.abs(v-vdd*want[k])>.08))throw Error('兩軌或預充讀值不符 '+bits+' '+phase+' '+sample);
  return {bits,phase,ns:time[j]*1e9,sample,want};
 }));
 return {time,values,observed};
}
