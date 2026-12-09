export const target=[1.8,3,5.8,6.9,7.4,8.8,9.5,10.8];
export const deviceRows=[
 ['MPRE','y','phi','vdd','vdd','PDEV'],['MWEAK','y','0','vdd','vdd','PDEV'],
 ['MA','y','a','x','0','NDEV'],['MB','x','b','tail','0','NDEV'],['MFOOT','tail','phi','0','0','NDEV']
];
export function validateNet(net){
 for(const row of deviceRows) if(!net.includes('\n'+row.join(' ')+' W='))throw Error('裝置端點不符：'+row[0]);
 for(const row of ['VB b 0 0','CY y 0 15f','CX x 0 10f','MWEAK y 0 vdd vdd PDEV W=.25u L=3u'])
  if(!net.includes('\n'+row+'\n'))throw Error('預設條件不符：'+row);
 return net;
}
const names=['time','v(phi)','v(a)','v(b)','v(y)','v(x)'];
export function sampleParam(value){const n=Number(value);return target.includes(n)?n:7.4;}
export function data(wave){
 const [time,...signals]=names.map(n=>wave.data.find(v=>v.name.toLowerCase()===n)?.values);
 if(!time?.length||signals.some(s=>s?.length!==time.length))throw Error('缺少波形記錄');
 const samples=target.map(ns=>{
  const i=time.findIndex(t=>t>=ns*1e-9);if(i<0)throw Error('缺少取樣點：'+ns);
  return {ns,t:time[i]*1e9,v:signals.map(s=>s[i])};
 });
 const near=(v,x)=>Math.abs(v-x)<.06;
 const {v:before}=samples[3],{v:dip}=samples[4],{v:weak}=samples[5],{v:restored}=samples[6];
 if(!signals[2].every(v=>near(v,0))||!near(samples[1].v[0],1.8)||!near(samples[1].v[1],0)||!near(samples[1].v[3],1.8)||
    !near(before[0],1.8)||!near(before[1],0)||!near(before[3],1.8)||!near(before[4],0)||
    !near(dip[0],1.8)||!near(dip[1],1.8)||dip[3]>=before[3]-.35||dip[4]<.8||
    !near(weak[0],1.8)||!near(weak[1],1.8)||weak[3]-dip[3]<.08||
    !near(restored[0],0)||!near(restored[3],1.8))
  throw Error('未重現第二次評估的下凹、弱拉升與下一次預充回復。');
 return {time,signals,samples};
}
export function csv({time,signals}){
 return ['time_s,phi_V,A_V,B_V,Out_V,X_V',...Array.from(time,(t,i)=>[t,...signals.map(s=>s[i])].join(','))].join('\n')+'\n';
}
