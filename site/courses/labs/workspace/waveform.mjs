import {colors,label,svg,wire} from './svg.mjs';

export const waveSize={width:400,height:218};
export function waveform(spec,run) {
  const x0=37,x1=386,y0=155,yTop=37;
  const x=value=>x0+(x1-x0)*value/spec.range;
  const y=value=>y0-(y0-yTop)*value/2;
  const line=(x1,y1,x2,y2,color,attr)=>wire(`M${x1} ${y1}L${x2} ${y2}`,color,attr);
  const anchor=(a,b,s)=>label(a,b,s,'text-anchor="middle"');
  let out=line(x0,yTop,x0,y0,'#607b75')+line(x0,y0,x1,y0,'#607b75')+label(9,25,'V');
  for(const v of [.9,1.8]) out+=line(x0,y(v),x1,y(v),'#bac7bf','stroke-dasharray="3 4"')+anchor(19,y(v)+5,v);
  out+=anchor(19,y0+5,'0');
  for(const mark of spec.ticks) out+=line(x(mark),y0,x(mark),y0+4,'#607b75')+anchor(x(mark),y0+20,mark);
  for(const mark of spec.samples) {
    out+=line(x(mark),yTop,x(mark),y0,'#688d86','stroke-dasharray="3 4"')+anchor(x(mark),27,mark+' ns');
  }
  for(const [i,name] of spec.signals.entries()){
    const points=run.samples.map(sample=>x(sample[0]).toFixed(2)+','+y(sample[i+1]).toFixed(2)).join(' ');
    const legendX=37+112*i;
    const dash=i===0?'':`stroke-dasharray="${i===1?'6 3':'2 3'}"`;
    out+=`<polyline points="${points}" fill="none" stroke="${colors[i]}" stroke-width="2.25" ${dash}/>`+
      line(legendX,201,legendX+19,201,colors[i],dash)+label(legendX+25,205,name);
  }
  for(const mark of spec.samples) {
    const i=run.samples.findIndex(sample=>sample[0]>=mark);
    if(i<1) continue;
    const [left,right]=run.samples.slice(i-1,i+1);
    const value=left[1]+(right[1]-left[1])*(mark-left[0])/(right[0]-left[0]);
    out+=`<circle cx="${x(mark)}" cy="${y(value)}" r="3.5" fill="${colors[0]}" stroke="#f9f6ee"/>`;
  }
  return svg(waveSize.width,waveSize.height,spec.title+' · '+run.label,
    out+anchor(209,190,spec.axis));
}
