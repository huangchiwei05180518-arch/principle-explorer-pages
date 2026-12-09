// Local mechanism model for A5 printed p5-14: not the full adder.
// Switch Sfirst substitutes the rest of the first-cycle charge path.
// Switch S1 abstracts conducting M1 without asserting gate sizing or pass threshold.
export function qDeck(withQ, connectM1=true){
  return [
    'A5 p5-14 two-cycle charge redistribution, teaching abstraction',
    'VDD vdd 0 1.8',
    'VPHI phi 0 PWL(0 1.8 1n 1.8 1.02n 0 3n 0 3.02n 1.8 5n 1.8 5.02n 0 7n 0)',
    'VF first 0 PWL(0 0 1.18n 0 1.20n 1.8 2.68n 1.8 2.70n 0 7n 0)',
    'VM1 m1ctl 0 '+(connectM1?'PWL(0 0 5.23n 0 5.25n 1.8 7n 1.8)':'0'),
    'Sfirst vdd n2 first 0 branch',
    'S1 n2 n3 m1ctl 0 branch',
    'Mreset3 n3 phi 0 0 N W=1u L=0.18u',
    ...(withQ?['MQ n2 phi 0 0 N W=1u L=0.18u']:[]),
    'C2 n2 0 16f','C3 n3 0 16f',
    '.model branch SW (RON=130 ROFF=1e14 VT=.9 VH=.03)',
    '.model N NMOS (LEVEL=1 VTO=.45 KP=110u LAMBDA=.04)',
    '.ic v(n2)=0 v(n3)=0',
    '.tran 2p 7n 0 2p uic',
    '.save v(phi) v(first) v(m1ctl) v(n2) v(n3)',
    '.end',
    ''
  ].join('\n');
}

export function qResult(wave){
  const keys=['time','v(phi)','v(first)','v(m1ctl)','v(n2)','v(n3)'];
  const [time,...series]=keys.map(k=>wave.data.find(r=>r.name.toLowerCase()===k)?.values);
  if(!time?.length||series.some(s=>s?.length!==time.length))throw Error('缺少 ngspice 節點或取樣時間');
  const points=[1.8,4.6,6.1].map(ns=>{
    const k=time.findIndex(t=>t>=ns*1e-9);
    if(k<0)throw Error('缺少 '+ns+' ns 取樣');
    return {ns,phi:series[0][k],m1:series[2][k],n2:series[3][k],n3:series[4][k]};
  });
  return {time,series,points};
}
