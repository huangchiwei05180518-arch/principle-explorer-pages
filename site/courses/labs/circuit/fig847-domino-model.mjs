import {compileMos,readMos,atMos} from './mos-transient.mjs';
import {runDeck} from '../cmos/spice-session.mjs';
export const phases={precharge:.8,evaluate:3,withdraw:4.7,reset:5.8};
const railPins={
 single:[['q','y',[['s','a'],['sb','b']]]],
 dual:[['ql','yl',[['s','ab'],['sb','bb']]],['qh','yh',[['sb','b'],['s','a']]]]
};
export function domino847Project(which='dual',a=1,b=0,s=1,{withdraw=false,contention=false}={}){
 if(!Object.hasOwn(railPins,which)||![a,b,s].every(v=>[0,1].includes(v))||withdraw&&contention)throw Error('Unexpected Fig.8.47 case');
 const dcs=(p,n)=>({id:'v'+p,p,n:'0',kind:'dc',v:n});
 const pwl=(p,points)=>({id:'v'+p,p,n:'0',kind:'pwl',points});
 const mos=(id,k,d,g,s,w)=>({id:'m'+id,kind:'mos',d,g,s,b:k==='p'?'vdd':'0',model:k==='p'?'PDEV':'NDEV',w,l:.18});
 const cap=(p,ff)=>({id:'c'+p,kind:'cap',p,n:'0',ff});
 const clock=pwl('phi',[['0',0],['1n',0],['1.02n',1.8],['5n',1.8],['5.02n',0],['6n',0]]);
 const input=(p,value)=>{
  if(!value)return dcs(p,0);
  if(contention)return dcs(p,1.8);
  const stop=withdraw?'4n':'4.94n', fall=withdraw?'4.02n':'4.96n';
  return pwl(p,[['0',0],['1.20n',0],['1.22n',1.8],[stop,1.8],[fall,0],['6n',0]]);
 };
 const inputs=which==='dual'?{a,ab:1-a,b,bb:1-b,s,sb:1-s}:{a,b,s,sb:1-s};
 const parts=[dcs('dd',1.8),clock,...Object.entries(inputs).map(([p,v])=>input(p,v))];
 parts[0].p='vdd';
 for(const [q,y,branches] of railPins[which]){
  parts.push(mos(q+'p','p',q,'phi','vdd',2),...branches.flatMap(([top,lower],i)=>{
   const mid=q+'m'+(i+1);
   return [mos(mid+'a','n',q,top,mid,1),mos(mid+'b','n',mid,lower,'0',1)];
  }),
  // H is an abstract inverter in the source image: high-trip teaching sizing, no published W/L.
  mos(y+'p','p',y,q,'vdd',4),mos(y+'n','n',y,q,'0',1),cap(q,30),cap(y,20));
 }
 const nets=[...new Set(parts.flatMap(p=>p.kind==='mos'?[p.d,p.g,p.s,p.b]:[p.p,p.n]))];
 const probe=['phi',...Object.keys(inputs),...railPins[which].flatMap(r=>r.slice(0,2))];
 return {version:1,title:'A5 p5-21 Fig8.47 '+which+' domino',parts,nets,probes:[...probe.map(net=>({kind:'voltage',net})),{kind:'sourceCurrent',source:'vdd'}],tran:{step:'10p',stop:'6n',max:'10p'}};
}
export async function runDomino847(p){
 const deck=compileMos(p),raw=readMos(p,await runDeck(deck));
 return {deck,raw,samples:Object.fromEntries(Object.entries(phases).map(([k,ns])=>[k,atMos(raw,ns)]))};
}
