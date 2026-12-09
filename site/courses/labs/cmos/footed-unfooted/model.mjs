export const supply=1.8, signals=['clk','a','yf','yu','ifoot','iopen'];
export const cases=[
 {key:'foot',v:'vf',y:'yf',tail:'nf',clocked:true},
 {key:'open',v:'vu',y:'yu',tail:'0',clocked:false},
];
export const mos=c=>[
 ['MP'+c.key,c.y,'clk',c.v,c.v,'PDEV'],
 ['MN'+c.key,c.y,'a',c.tail,'0','NDEV'],
 ...(c.clocked?[['MF'+c.key,c.tail,'clk','0','0','NDEV']]:[]),
];
export function deck(){
 return ['A5 p5-7 Figure 9.24 footed and unfooted PDN; representative one input','Vf vf 0 1.8','Vu vu 0 1.8',
 'Vc clk 0 PWL(0 0 4.5n 0 4.55n 1.8 6.5n 1.8 6.55n 0)',
 'Va a 0 PWL(0 0 1.4n 0 1.45n 1.8 2.3n 1.8 2.35n 0 4.8n 0 4.85n 1.8 6.4n 1.8 6.45n 0)',
 ...cases.flatMap(c=>[...mos(c).map(m=>m.join(' ')+' W='+(m[5]==='PDEV'?'.65u':'1.6u')+' L=.18u'),'C'+c.key+' '+c.y+' 0 12f']),
 '.model PDEV PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)','.model NDEV NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
 '.tran 5p 8n 0 5p','.save v(clk) v(a) v(yf) v(yu) i(vf) i(vu)','.end',''].join('\n');
}
export const probes=[[1,'預充基準'],[2,'預充期間 A＝1'],[3.4,'A 回低，恢復預充'],[6,'φ 高，A 穩定為 1'],[7.8,'回到預充']];
export function read(wave){
 const keys=['time','v(clk)','v(a)','v(yf)','v(yu)','i(vf)','i(vu)'];
 const [t,...arr]=keys.map(k=>wave.data.find(x=>x.name.toLowerCase()===k)?.values);
 if(!t?.length||arr.some(s=>s?.length!==t.length))throw Error('模擬未回傳全部資料');
 const series=arr.map((s,i)=>i<4?s:Array.from(s,v=>-v*1e6));
 const samples=probes.map(([n,stage])=>{const j=t.findIndex(v=>v>=n*1e-9);if(j<0)throw Error('缺少取樣點');return {stage,ns:t[j]*1e9,v:series.map(s=>s[j])};});
 const close=(v,r)=>Math.abs(v-r)<.06;
 for(const k of [0,2,4])if(!samples[k].v.slice(2,4).every(v=>close(v,supply)))throw Error('預充恢復不符');
 const [clock,a,yf,yu,ifoot,iopen]=samples[1].v;
 if(!close(clock,0)||!close(a,supply)||!close(yf,supply)||yu>yf-.35||Math.abs(ifoot)>1||iopen<30)throw Error('預充時導通比較不符');
 const [clk2,a2,yf2,yu2]=samples[3].v;
 if(!close(clk2,supply)||!close(a2,supply)||!close(yf2,0)||!close(yu2,0))throw Error('評估不符');
 return {t,series,samples};
}
