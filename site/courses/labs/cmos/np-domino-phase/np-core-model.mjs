// Candidate workbench model. Reproduces the phase sequence of Fig. 8.46(a),
// substituting a one-device network for each abstract source logic box.
// Source variants (b), (c) still require separate figure verification.
const row=(name,d,g,s,pol)=>[name,d,g,s,pol==='P'?'vdd':'0',pol,pol==='P'?'2u':'1u'];
export const nStage=(i,input)=>[
 row('MPre'+i,'x'+i,'phi','vdd','P'),
 row('MNLogic'+i,'x'+i,input,'z'+i,'N'),
 row('MNFoot'+i,'z'+i,'phi','0','N')
];
export const pStage=(i,input)=>[
 row('MPHead'+i,'z'+i,'phib','vdd','P'),
 row('MPLogic'+i,'x'+i,input,'z'+i,'P'),
 row('MDis'+i,'x'+i,'phib','0','N')
];
export const coreRows=[...nStage(1,'a'),...pStage(2,'x1'),...nStage(3,'x2')];
export const keys=['time','v(phi)','v(phib)','v(a)','v(x1)','v(x2)','v(x3)'];
export function deck(active){
 return [
  'A5 p5-13 phase reconstruction: simplified N/P/N networks; sizes illustrative',
  'VDD vdd 0 1.8','VPHI phi 0 PWL(0 0 1n 0 1.02n 1.8 5n 1.8 5.02n 0 6n 0)',
  'VPHIB phib 0 PWL(0 1.8 1n 1.8 1.02n 0 5n 0 5.02n 1.8 6n 1.8)',
  'VA a 0 '+(active?'PWL(0 0 1.48n 0 1.5n 1.8 4.75n 1.8 4.77n 0 6n 0)':'0'),
  ...coreRows.map(r=>r.slice(0,6).join(' ')+' W='+r[6]+' L=.18u'),
  'CX1 x1 0 16f','CX2 x2 0 16f','CX3 x3 0 16f',
  '.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
  '.model P PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)',
  '.tran 2p 6n 0 2p','.save '+keys.slice(1).join(' '),'.end',''
 ].join('\n');
}
export function inspect(wave,active){
 const [time,...series]=keys.map(k=>wave.data.find(r=>r.name.toLowerCase()===k)?.values);
 if(!time?.length||series.some(s=>s?.length!==time.length))throw Error('缺少 ngspice 資料');
 const samples=[.8,1.2,2.6,4.9,5.8].map(ns=>{
  const i=time.findIndex(x=>x>=ns*1e-9);if(i<0)throw Error('找不到教學取樣點');
  return {ns,nodes:series.map(s=>s[i])};
 });
 const high=1.8, low=0, from=(a,truth)=>a.every((v,i)=>Math.abs(v-truth[i])<.1);
 const reset=[high,low,high], read=active?[low,high,low]:reset;
 for(const [n,s] of samples.entries()){
  const expected=n===2||n===3?read:reset;
  if(!from(s.nodes.slice(3),expected))throw Error('N/P/N phase failed at '+s.ns+' ns; got '+s.nodes.slice(3));
 }
 return {samples,time,series};
}
