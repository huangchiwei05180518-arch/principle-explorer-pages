import {coreRows} from './np-core-model.mjs';
const mos=(name,d,g,s,pol)=>[name,d,g,s,pol==='P'?'vdd':'0',pol,pol==='P'?'2u':'1u'];
const inverter=(idx,input,output)=>[mos('MInvP'+idx,output,input,'vdd','P'),mos('MInvN'+idx,output,input,'0','N')];
export const pGateRows=[
 mos('MClockP','s','phib','vdd','P'),
 mos('MPA','y','a','s','P'),
 mos('MPB','y','b','s','P'),
 mos('MClockN','y','phib','0','N')
];
export const branchedRows=[...coreRows,...inverter(1,'x1','xn1'),...inverter(2,'x2','xn2')];
const stimuli={
 'B00':['PWL(0 1.8 1.5n 1.8 1.52n 0 6n 0)','PWL(0 1.8 1.55n 1.8 1.57n 0 6n 0)'],
 'B01':['PWL(0 1.8 1.5n 1.8 1.52n 0 6n 0)','1.8'],
 'B10':['1.8','PWL(0 1.8 1.55n 1.8 1.57n 0 6n 0)'],
 'B11':['1.8','1.8']
};
const tail=[
 '.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
 '.model P PMOS (LEVEL=1 VTO=-.45 KP=55u LAMBDA=.04)',
 '.tran 2p 6n 0 2p'
];
export function deckVariant(mode){
 const isB=mode[0]==='B';
 const rows=isB?pGateRows:branchedRows;
 const nodes=isB?['y']:['x1','x2','x3','xn1','xn2'];
 const stimulus=isB?['VA a 0 '+stimuli[mode][0],'VB b 0 '+stimuli[mode][1]]:
  ['VA a 0 '+(mode==='C-trigger'?'PWL(0 0 1.48n 0 1.5n 1.8 4.75n 1.8 4.77n 0 6n 0)':'0')];
 return [
  'NCTU A5 Fig 8.46 '+mode+' educational phase reconstruction',
  'VDD vdd 0 1.8','VPHI phi 0 PWL(0 0 1n 0 1.02n 1.8 5n 1.8 5.02n 0 6n 0)',
  'VPHIB phib 0 PWL(0 1.8 1n 1.8 1.02n 0 5n 0 5.02n 1.8 6n 1.8)',
  ...stimulus,...rows.map(r=>r.slice(0,6).join(' ')+' W='+r[6]+' L=.18u'),
  ...nodes.map(n=>'C_'+n+' '+n+' 0 16f'),...tail,
  '.save '+[...(isB?['phib','a','b']:['phi','phib','a']),...nodes].map(n=>'v('+n+')').join(' '),'.end',''
 ].join('\n');
}
export function sampleVariant(raw,mode){
 const series=new Map(raw.data.map(w=>[w.name.toLowerCase(),w.values])),time=series.get('time');
 const nodes=mode[0]==='B'?['y']:['x1','x2','x3','xn1','xn2'];
 const ns=[.8,1.2,2.6,4.9,5.8];
 if(!(time?.length>100))throw Error('missing time');
 return ns.map(t=>{
  const i=time.findIndex(u=>u>=t*1e-9);if(i<1)throw Error('missing sample');
  const vs=nodes.map(n=>series.get('v('+n+')')?.[i]);
  if(vs.some(v=>!Number.isFinite(v)))throw Error('missing voltages');
  return {ns:t,vs,bits:vs.map(v=>+((v)>0.9))};
 });
}
