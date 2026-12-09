export const gates={
 inv:{label:'INV',neq:2, rows:[['MP','y','phi','vdd','p',1],['MA','y','a','tail','n',2],['MF','tail','phi','0','n',2]]},
 nand:{label:'NAND2',neq:3,rows:[['MP','y','phi','vdd','p',1],['MA','y','a','mid','n',3],['MB','mid','b','tail','n',3],['MF','tail','phi','0','n',3]]},
 nor:{label:'NOR2',neq:2,rows:[['MP','y','phi','vdd','p',1],['MA','y','a','tail','n',2],['MB','y','b','tail','n',2],['MF','tail','phi','0','n',2]]}
};
const get=id=>gates[Object.hasOwn(gates,id)?id:'inv'];
export const valid=id=>Object.hasOwn(gates,id)?id:'inv';
export function paths(id,a,b){
 const rows=get(id).rows.filter(([_,d,g,s,t])=>t==='n'&&(g==='phi'||(g==='a'?a:b)));
 const walk=(v,used)=>v==='0'?[used]:rows.filter(r=>r[1]===v&&!used.includes(r)).flatMap(r=>walk(r[3],[...used,r]));
 return walk('y',[]);
}
export function effort(id){
 const {rows}=get(id);
 const worst=Math.max(...[0,1].flatMap(a=>[0,1].flatMap(b=>paths(id,a,b).map(p=>p.reduce((s,r)=>s+1/r[5],0)))));
 return {worst,g:rows.find(r=>r[2]==='a')[5],p:rows.filter(r=>r[1]==='y'||r[3]==='y').reduce((s,r)=>s+r[5],0)};
}
const combos=[[0,0],[0,1],[1,0],[1,1]];
const stimulus=(which)=>'PWL(0 0 '+combos.map(([a,b],i)=>{const t=3*i+0.15,v=which===0?a:b;return t+'n '+(i?1.8*combos[i-1][which]:0)+' '+(t+.05)+'n '+(1.8*v);}).join(' ')+')';
export function deck(id){
 const {label,rows}=get(id);
 return ['Zhou A5 p5-7 Fig9.25 '+label+' educational LEVEL=1 model; widths normalized to W0',
 'VS vdd 0 1.8','VA a 0 '+stimulus(0),'VB b 0 '+stimulus(1),
 'VP phi 0 PWL(0 0 '+combos.map((_,i)=>[.9,.95,2.6,2.65].map((t,j)=>(3*i+t)+'n '+([0,1.8,1.8,0][j])).join(' ')).join(' ')+')',
 ...rows.map(([n,d,g,s,t,w])=>[n,d,g,s,t==='p'?'vdd':'0',t==='p'?'PDEV':'NDEV','W='+(.5*w)+'u','L=.18u'].join(' ')),
 'CY y 0 12f','.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)','.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
 '.tran 5p 12n 0 5p','.save v(phi) v(a) v(b) v(y)','.end',''].join('\n');
}
export function checkWave(id,w){
 const find=k=>w.data.find(v=>v.name.toLowerCase()===k)?.values;
 const t=find('time'), series=['v(phi)','v(a)','v(b)','v(y)'].map(find);
 if(!t?.length||series.some(x=>x?.length!==t.length))throw Error('缺少模擬資料');
 const sample=(t0,exp)=>{const j=t.findIndex(v=>v>=t0*1e-9);if(j<0)throw Error('缺少取樣點');const v=series.map(x=>x[j]);
 if(v.some((x,k)=>Math.abs(x-exp[k]*1.8)>.12))throw Error('第 '+t0+' ns 的狀態不符：'+v);return v;};
 return combos.map(([a,b],i)=>({a,b,pre:sample(i*3+.8,[0,a,b,1])[3],eval:sample(i*3+2.5,[1,a,b,+!paths(id,a,b).length])[3]}));
}

