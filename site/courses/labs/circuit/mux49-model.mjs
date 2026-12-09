export const cases=['tg-symbol','tg-transistor','static'];
export const sourceSides=Object.freeze([
 Object.freeze({input:'a',internal:'n1',ng:'s',pg:'sb'}),
 Object.freeze({input:'b',internal:'n2',ng:'sb',pg:'s'}),
]);
const mos=(id,kind,d,g,s)=>({id,kind,d,g,s,b:kind==='p'?'vdd':'0'});
export function devices(which){
 if(!cases.includes(which))throw RangeError('未知電路');
 return sourceSides.flatMap(({input:a,internal:m,ng,pg})=>{
  const p=which==='static'?m+'p':m, n=which==='static'?m+'n':m;
  return [mos('mp'+a,'p',p,a,'vdd'),mos('mp'+a+'s','p','yb',pg,p),mos('mn'+a+'s','n','yb',ng,n),mos('mn'+a,'n',n,a,'0')];
 });
}
export function muxDeck(which,{a=0,b=1,s=1,pulse=false,extra=0}={}){
 if(![a,b,s].every(x=>[0,1].includes(x))||typeof pulse!=='boolean'||!Number.isFinite(extra)||extra<0||extra>100||(!pulse&&extra!==0))throw RangeError('輸入或電容條件無效');
 const wave='PULSE(0 1.8 1n 50p 50p 2n 6n)', input=(k,v)=>(pulse&&(s?'a':'b')===k)?wave:String(v*1.8);
 return [
  'A5 p5-17 Fig. 9.49 '+which+'; educational 1.8 V Level 1 DC/step fixture',
  'Vdd vdd 0 1.8','Va a 0 '+input('a',a),'Vb b 0 '+input('b',b),'Vs s 0 '+s*1.8,'Vsb sb 0 '+(1-s)*1.8,
  ...devices(which).map(q=>[q.id,q.d,q.g,q.s,q.b,q.kind.toUpperCase()+'DEV','W='+(q.kind==='p'?'2u':'1u'),'L=.18u'].join(' ')),
  'Cload yb 0 20f',
  ...(which!=='static'&&extra>0?['Cextra1 n1 0 '+extra+'f','Cextra2 n2 0 '+extra+'f']:[]),
  '.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u GAMMA=.4 PHI=.7 LAMBDA=.04)',
  '.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u GAMMA=.4 PHI=.7 LAMBDA=.04)',
  '.tran 5p '+(pulse?'5n':'1n')+' 0 5p',
  '.save v(a) v(b) v(s) v(sb) v(yb) '+(which==='static'?'v(n1p) v(n1n) v(n2p) v(n2n)':'v(n1) v(n2)'),
  '.end','',
 ].join('\n');
}
export function readMux(raw){
 const d=Object.fromEntries(raw.data.map(x=>[x.name.toLowerCase(),x.values]));
 if(!d.time?.length||!d['v(yb)']?.length)throw Error('輸出波形不完整');
 return d;
}
export function measure(d,k='v(yb)',ns=.75){
 const i=d.time.findIndex(t=>t>=ns*1e-9);
 if(i<0||!d[k]?.length)throw Error('沒有該節點或取樣時間');
 return d[k][i];
}
export function edge(d,key,at,up){
 const t=d.time,v=d[key];
 for(let i=1;i<v.length;i++){
  if(t[i]<at*1e-9)continue;
  if(up?v[i]>=.9&&v[i-1]<.9:v[i]<=.9&&v[i-1]>.9){
   return (t[i-1]+(t[i]-t[i-1])*(.9-v[i-1])/(v[i]-v[i-1]))*1e12;
  }
 }
 throw Error('未找到 0.9 V 交越');
}
