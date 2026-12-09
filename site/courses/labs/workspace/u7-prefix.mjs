import {bit} from "./u7-model.mjs";
import {label,svg,wire} from "./svg.mjs";

export const families={bk:"Brent–Kung",sk:"Sklansky",ks:"Kogge–Stone"};
const offsets=[1,2,4];
const stages={
  bk:[...offsets.map(d=>Array.from({length:8/(2*d)},(_,i)=>[(i+1)*2*d-1,(i+1)*2*d-1-d])),
    [[5,3]],[[2,1],[4,3],[6,5]]],
  sk:offsets.map(d=>Array.from({length:8},(_,i)=>i).filter(i=>i%(2*d)>=d)
    .map(i=>[i,Math.floor(i/(2*d))*2*d+d-1])),
  ks:offsets.map(d=>Array.from({length:8-d},(_,i)=>[i+d,i])),
};

export function prefixNetwork(family,{a,b,cin},carryOut){
  const inputs=Array.from({length:8},(_,i)=>({
    bit:i,lo:i,hi:i,g:bit(a,i)&bit(b,i),p:bit(a,i)^bit(b,i),depth:0,parents:[],
  }));
  const rows=[inputs];
  const widths=[0];
  let merges=0,fanout=0,wires=0;
  for(const pairList of stages[family]){
    const links=new Map(pairList);
    const previous=rows.at(-1);
    const loads=Array(8).fill(1);
    const row=previous.map((high,i)=>{
      if(!links.has(i))return {...high,parents:[i]};
      const j=links.get(i),low=previous[j];
      loads[j]++;
      wires+=i-j;
      return {bit:i,lo:low.lo,hi:high.hi,g:high.g|(high.p&low.g),p:high.p&low.p,
        depth:1+Math.max(high.depth,low.depth),parents:[i,j]};
    });
    merges+=links.size;
    widths.push(links.size);
    fanout=Math.max(fanout,...loads);
    rows.push(row);
  }
  const finals=rows.at(-1);
  const carries=[cin,...finals.map(({g,p})=>g|(p&cin))];
  const active=Array(rows.length);
  active[rows.length-1]=[carryOut-1];
  for(let i=rows.length-1;i>0;i--){
    active[i-1]=[...new Set(active[i].flatMap(col=>rows[i][col].parents))];
  }
  return {family,carryOut,carries,rows,active,merges,widths,fanout,wires,
    depth:Math.max(...finals.map(node=>node.depth)),sum:(a^b)^carries.slice(0,8).reduce((v,c,i)=>v|(c<<i),0)};
}

const center='text-anchor="middle"';
const bold='font-weight="700"';
export function prefixFigure(data){
  const x=i=>320-41*i,y=i=>47+27*i,outY=213;
  const color="#096b60", quiet="#b2c4bc";
  const text=(a,b,t,extra="")=>label(a,b,t,`font-size="15" ${extra}`);
  const heading=text(12,19,families[data.family],bold);
  let edges="",nodes="";
  for(let i=0;i<8;i++)nodes+=text(x(i),41,i,center);
  for(let stage=1;stage<data.rows.length;stage++){
    const row=data.rows[stage];
    for(let i=0;i<8;i++){
      const active=data.active[stage].includes(i),px=x(i),py=y(stage);
      const node=row[i],joined=node.parents.length===2;
      for(const origin of node.parents){
        const ox=x(origin),start=y(stage-1);
        edges+=wire(`M${ox} ${start}V${start+7}L${px} ${py-6}V${py}`,active?color:quiet,
          active?'style="stroke-width:2.4"':'');
      }
      if(joined)nodes+=`<rect x="${px-5}" y="${py-5}" width="10" height="10"
        fill="${active?color:"#e0eae4"}" stroke="${active?color:"#738f83"}"><title>[${node.hi}:${node.lo}]</title></rect>`;
    }
  }
  for(let i=0;i<8;i++){
    const selected=i===data.carryOut-1;
    edges+=wire(`M${x(i)} ${y(data.rows.length-1)}V${outY-16}`,selected?color:quiet);
    nodes+=text(x(i),outY,"C"+(i+1),selected?center+" "+bold:center);
  }
  const status=`C${data.carryOut} = ${data.carries[data.carryOut]}`;
  const annotation=text(12,240,"■ Merge",bold)+text(338,240,status,'text-anchor="end" '+bold);
  return svg(350,250,`${families[data.family]} prefix tree. Highlighted structure for ${status}.`,heading+edges+nodes+annotation);
}
