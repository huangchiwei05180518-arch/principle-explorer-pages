// 導線和元件的電流：把電路圖的導線拆成一段一段，再用「流進一個接點的電流等於流出的電流」逐段推算。
// 只讀電路圖回傳的座標（wires、pins、ports）和模擬結果，不自己猜接法；推不出來的段落標成 null，畫面上就不畫、不報數字。
import {interpolate} from './simulate.mjs';

// 元件內部由 from 接腳流到 to 接腳的電流。ngspice 對導通的 NMOS 和 PMOS 都回報正值：NMOS 是汲極到源極，PMOS 是源極到汲極。
export const pathOf=part=>part.kind==='nmos'?['d','s']:part.kind==='pmos'?['s','d']:['p','n'];
export function currentIn(wave,id,time){
 const part=wave.circuit.parts.find(part=>part.id===id);
 if(part.kind.endsWith('mos'))return interpolate(wave,`id(${part.id})`,time);
 if(part.kind==='res')return (interpolate(wave,`v(${part.p})`,time)-interpolate(wave,`v(${part.n})`,time))/Number(part.spice.value);
 const trace=`i(${part.id})`;
 return wave.values[trace]?interpolate(wave,trace,time):null;
}

const key=([x,y])=>x+' '+y, EPS=.01;
const on=([x,y],[[ax,ay],[bx,by]])=>x>=Math.min(ax,bx)-EPS&&x<=Math.max(ax,bx)+EPS&&y>=Math.min(ay,by)-EPS&&y<=Math.max(ay,by)+EPS;
// 回傳每一段：{net,from,to,terms}。terms 是 [{part,sign}]（part 是元件名），這一段由 from 流到 to 的電流＝Σ sign×元件電流。
export function segments({wires,pins,ports},circuit){
 const parts=new Map(circuit.parts.map(part=>[part.id,part])), list=[];
 for(const net of new Set(wires.map(wire=>wire.net))){
  const pieces=wires.filter(wire=>wire.net===net).flatMap(({points})=>points.slice(1).map((point,i)=>[points[i],point])).filter(([a,b])=>key(a)!==key(b));
  const mine=pins.filter(pin=>pin.net===net), exits=ports.filter(port=>port.net===net), marks=[...pieces.flat(),...mine.map(pin=>pin.at),...exits.map(port=>port.at)];
  const nodes=new Map(), edges=new Map(), node=at=>{if(!nodes.has(key(at)))nodes.set(key(at),{at,edges:[],terms:new Map(),exits:0});return nodes.get(key(at));};
  // 接點落在線段中間時，從那裡切開。重疊的線只留一條。
  for(const [a,b] of pieces){
   const cuts=[...new Map(marks.filter(mark=>on(mark,[a,b])).map(mark=>[key(mark),mark])).values()].sort((p,q)=>Math.hypot(p[0]-a[0],p[1]-a[1])-Math.hypot(q[0]-a[0],q[1]-a[1]));
   for(let i=1;i<cuts.length;i++){const name=[key(cuts[i-1]),key(cuts[i])].sort().join('|');if(!edges.has(name))edges.set(name,{net,from:cuts[i-1],to:cuts[i],terms:null});}
  }
  for(const edge of edges.values())for(const at of [edge.from,edge.to])node(at).edges.push(edge);
  // terms 記「從元件流進這個接點」的電流。閘極不通直流，這份教學模型也沒有閘極電容。
  for(const pin of mine){
   const spot=nodes.get(key(pin.at)), part=parts.get(pin.part), [start,end]=pathOf(part);
   if(!spot||pin.name!==start&&pin.name!==end)continue;
   spot.terms.set(part.id,(spot.terms.get(part.id)??0)+(pin.name===end?1:-1));
  }
  for(const exit of exits){const spot=nodes.get(key(exit.at));if(spot)spot.exits++;}
  const seen=new Set();
  for(const start of nodes.values()){
   if(seen.has(start))continue;
   const group=[start];seen.add(start);
   for(const item of group)for(const edge of item.edges)for(const at of [edge.from,edge.to]){const next=nodes.get(key(at));if(!seen.has(next)){seen.add(next);group.push(next);}}
   const total=new Map(), doors=group.filter(item=>item.exits);
   for(const item of group)for(const [id,sign] of item.terms)total.set(id,(total.get(id)??0)+sign);
   for(const [id,sign] of total)if(!sign)total.delete(id);
   // 和外面相接的地方超過一個，就分不出電流從哪裡出去。
   if(doors.length>1&&total.size)continue;
   if(doors.length===1)for(const [id,sign] of total)doors[0].terms.set(id,(doors[0].terms.get(id)??0)-sign);
   // 從末端往內收：末端流進來的，全部走它唯一剩下的那一段。繞成一圈的段落沒有末端，收不到，就留著 null：圈裡各走多少分不出來。
   const left=new Map(group.map(item=>[item,new Set(item.edges)])), ends=group.filter(item=>item.edges.length===1);
   for(const end of ends){
    const [edge]=left.get(end);if(!edge)continue;
    const other=nodes.get(key(nodes.get(key(edge.from))===end?edge.to:edge.from)), out=nodes.get(key(edge.from))===end?1:-1;
    edge.terms=[...end.terms].filter(([,sign])=>sign).map(([id,sign])=>({part:id,sign:sign*out}));
    for(const [id,sign] of end.terms)other.terms.set(id,(other.terms.get(id)??0)+sign);
    left.get(end).delete(edge);left.get(other).delete(edge);if(left.get(other).size===1)ends.push(other);
   }
  }
  list.push(...edges.values());
 }
 return list;
}
// 一段導線在某個時刻的電流（安培，from 到 to 為正）；推不出來是 null。
export function currentAlong(wave,segment,time){
 if(!segment.terms)return null;
 let sum=0;
 for(const {part,sign} of segment.terms){const value=currentIn(wave,part,time);if(value===null)return null;sum+=sign*value;}
 return sum;
}
export const amps=value=>{const size=Math.abs(value)*1e6;return size<.05?'0 µA':size>=999.5?(size/1e3).toFixed(2)+' mA':size>=99.95?size.toFixed(0)+' µA':size.toFixed(1)+' µA';};
