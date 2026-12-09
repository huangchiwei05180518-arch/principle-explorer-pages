import {cplProject,cplMeasure} from './cpl19-model.mjs';
export const variants=['cpl-bare','cpl-restored','eepl','dcvspg'];
export const measure847Pass=cplMeasure;
export function project847Pass(kind='eepl',a=1,b=0,s=1){
 if(!variants.includes(kind))throw Error('Unknown Fig.8.47 variant');
 const p=cplProject({a,b,s,restore:kind!=='cpl-bare'});
 p.title='A5 p5-21 Fig8.47 '+kind;
 // L is a low-trip inverter symbol, not a published device size.
 for(const q of p.parts.filter(q=>['mybp','myp'].includes(q.id)))q.w=.75;
 if(kind==='eepl'){
  p.parts.find(q=>q.id==='mrx').s='y';
  p.parts.find(q=>q.id==='mrxb').s='yb';
 }
 if(kind==='dcvspg'){
  // In this original there are no output inverters: raw rails are the final ports.
  const invert=new Set(['myn','myp','mybn','mybp','cy','cyb']);
  p.parts=p.parts.filter(q=>!invert.has(q.id));
  p.nets=p.nets.filter(n=>!['y','yb'].includes(n));
  p.probes=p.probes.filter(q=>!['y','yb'].includes(q.net));
 }
 return p;
}
export const final847=p=>p.title.endsWith('dcvspg')?{y:'x',yb:'xb'}:{y:'y',yb:'yb'};
