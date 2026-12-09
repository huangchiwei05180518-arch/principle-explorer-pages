import {poles,deviceGraph,other,stateOf} from './mux4ab-model.mjs';
export {poles,other,stateOf};
const mo=(id,d,g,s,b,model,w)=>({id,kind:'mos',d,g,s,b,model,w,l:.18});
export function splitGraph(options){
 const p=deviceGraph('tg',options);
 p.title='A5 p5-17 (c) split midpoint teaching audit';
 for(const row of poles){
  const pMid=row.mid+'p';
  p.nets.push(pMid);
  for(const d of p.parts.filter(x=>[1,2].some(k=>x.id==='m'+row.pin+'p'+k))){
   if(d.s===row.mid)d.s=pMid;
   if(d.d===row.mid)d.d=pMid;
  }
 }
 return p;
}
function drive(p,name,points){
 const src=p.parts.find(x=>x.p===name&&x.id.startsWith('v'));
 delete src.v;src.kind='pwl';src.points=points;
}
export function keeperGraph(added){
 // P4 high initially after explicitly applied data transition; P2 low at end.
 const p=deviceGraph('nmos',{a:0,b:0,data:[0,0,0,0]});
 p.title=added?'A5 p5-17 d illustrative feedback, deliberate off window':'A5 p5-17 b no keeper, matched deliberate off window';
 drive(p,'p4',[['0',0],['1n',0],['1.05n',1.8],['7n',1.8]]);
 drive(p,'ab',[['0',1.8],['2n',1.8],['2.05n',0],['7n',0]]);
 drive(p,'a',[['0',0],['4n',0],['4.05n',1.8],['7n',1.8]]);
 p.tran.stop='7n';
 p.probes.push({kind:'voltage',net:'ab'});
 if(added){
  p.nets.push('fb');
  p.parts.push(mo('mfn','fb','f','0','0','NDEV',1),mo('mfp','fb','f','vdd','vdd','PDEV',2),mo('mkeep','f','fb','vdd','vdd','PDEV',.16));
  p.probes.push({kind:'voltage',net:'fb'});
 }
 return p;
}
