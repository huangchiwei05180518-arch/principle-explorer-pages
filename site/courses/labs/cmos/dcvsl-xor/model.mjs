// Source: Zhou A5 p.5-6 four-input DCVSL schematic. Left Ybar is odd parity.
export const vdd=1.8, pitch=3;
export const stage=Object.freeze(['d','c','b']);
export const nets=Object.freeze([['yb','y'],['l1','r1'],['l2','r2'],['l3','r3']]);
export const rows=stage.map((s,i)=>{
 const [uL,uR]=nets[i],[dL,dR]=nets[i+1];
 return Object.freeze([
  ['MN'+s+'ll',uL,s,dL,'0','n'],
  ['MN'+s+'lr',uL,s+'b',dR,'0','n'],
  ['MN'+s+'rl',uR,s+'b',dL,'0','n'],
  ['MN'+s+'rr',uR,s,dR,'0','n']
 ].map(Object.freeze));
});
export const devices=Object.freeze([
 ['MPL','yb','y','vdd','vdd','p'],['MPR','y','yb','vdd','vdd','p'],
 ...rows.flat(),['MNaL','l3','a','0','0','n'],['MNaR','r3','ab','0','0','n']
].map(Object.freeze));
export const vectors=[...Array.from({length:16},(_,i)=>i^(i>>1)),0].map(n=>n.toString(2).padStart(4,'0'));
export function path(input){
 const bits=Object.fromEntries(['a','b','c','d'].map((x,i)=>[x,+input[i]]));
 const on=g=>g.length===1?bits[g]===1:bits[g[0]]===0;
 const linked=Object.create(null);
 for(const [name,d,g,s,b,p] of devices)if(p==='n'&&on(g)){
  (linked[d]??=[]).push(s);(linked[s]??=[]).push(d);
 }
 const reach=new Set(['0']),pending=['0'];
 while(pending.length)for(const p of linked[pending.pop()]||[])if(!reach.has(p)){reach.add(p);pending.push(p);}
 return {left:reach.has('yb'),right:reach.has('y')};
}
const pwl=(column,inv)=>{
 const volt=b=>(inv?1-Number(b):Number(b))*vdd;
 return 'PWL(0 '+volt(vectors[0][column])+vectors.slice(1).map((s,i)=>' '+((i+1)*pitch)+'n '+volt(vectors[i][column])+' '+((i+1)*pitch+.04)+'n '+volt(s[column])).join('')+')';
};
export function makeDeck(){
 return ['Static four-input DCVSL, A5 p.5-6, ideal complementary stimulus only','VDD vdd 0 '+vdd,
 ...['a','b','c','d'].flatMap((k,i)=>['V'+k+' '+k+' 0 '+pwl(i,false),'V'+k+'b '+k+'b 0 '+pwl(i,true)]),
 ...devices.map(([id,d,g,s,b,kind])=>[id,d,g,s,b,kind==='p'?'PDEV':'NDEV','W='+(kind==='p'?'0.8u':'2.4u'),'L=.18u'].join(' ')),
 'CY y 0 10f','CYB yb 0 10f','.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)',
 '.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)','.tran 6p '+(vectors.length*pitch)+'n 0 6p','.save v(a) v(b) v(c) v(d) v(y) v(yb)','.end',''].join('\n');
}
export function analyze(wave){
 const get=n=>wave.data.find(x=>x.name.toLowerCase()===n)?.values;
 const time=get('time'),values=['v(a)','v(b)','v(c)','v(d)','v(y)','v(yb)'].map(get);
 if(!time?.length||values.some(x=>x?.length!==time.length))throw Error('ngspice 未回傳完整兩軌資料。');
 return {time,values,observed:vectors.map((bits,i)=>{
  const t=(2.55+pitch*i)*1e-9,j=time.findIndex(s=>s>=t);
  if(j<0)throw Error('缺少穩態取樣點');
  const actual=values.slice(0,4).map(v=>v[j]>.9?'1':'0').join('');
  if(actual!==bits)throw Error('取樣輸入錯誤 '+actual+' != '+bits);
  const p=path(bits);return{bits,ns:time[j]*1e9,y:values[4][j],yb:values[5][j],expectedY:+p.left,expectedYb:+p.right};
 })};
}
