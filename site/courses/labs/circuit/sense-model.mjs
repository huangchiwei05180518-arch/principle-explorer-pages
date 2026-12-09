import {caseDelays,simulateSense} from '../cmos/b9/model.mjs';
export const probes=['pc','wl','sa','bl','blb','s','sb','q','qb'];
export async function runSense(bit,mode){
 if(![0,1].includes(bit)||!Object.hasOwn(caseDelays,mode))throw Error('無效的儲存位元或感測時序。');
 return simulateSense(bit,mode);
}
export function probeAt(result,name){
 if(!probes.includes(name))throw Error('無效的波形探針。');
 const time=result.time,x=result.voltage(name), t=result.sample,i=time.findIndex(n=>n>=t);
 if(i<1)throw Error('找不到取樣點。');
 return x[i-1]+((t-time[i-1])/(time[i]-time[i-1]))*(x[i]-x[i-1]);
}
