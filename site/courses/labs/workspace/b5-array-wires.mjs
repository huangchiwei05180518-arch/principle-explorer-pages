import {label,svg,wire} from "./svg.mjs";

const bits=(word,index)=>(word>>index)&1;
const teal="#087366", orange="#a8462b", muted="#9ab2a8", center='text-anchor="middle"';
const resultX=k=>381-47*k;
const rowY=j=>47+j*54;
const key=(j,k)=>j+":"+k;

export function rectangularArray(a,b){
  const size=4;
  const stages=[Array.from({length:size},(_,k)=>({k,p:bits(a,k)&bits(b,0),s:bits(a,k)&bits(b,0),c:0}))];
  const known=[stages[0][0].s];
  for(let j=1;j<size;j++){
    const before=Object.fromEntries(stages[j-1].map(v=>[v.k,v]));
    const cells=Array.from({length:size},(_,i)=>{
      const k=i+j,p=bits(a,i)&bits(b,j);
      const sIn=before[k]?.s??0,cIn=before[k-1]?.c??0;
      const t=p+sIn+cIn;
      return {k,p,sIn,cIn,s:t&1,c:t>>1};
    });
    known.push(cells[0].s);
    stages.push(cells);
  }
  const last=stages.at(-1);
  const sum=last.slice(1).reduce((word,c)=>word+(c.s<<c.k),0);
  const carry=last.reduce((word,c)=>word+(c.c<<(c.k+1)),0);
  const product=known.reduce((word,bit,i)=>word+(bit<<i),sum+carry);
  return {stages,known,sum,carry,product};
}

export function arrayConnectionFigure(a,b){
  const model=rectangularArray(a,b);
  const highlighted={row:2,col:3};
  const outputLinks=[];
  let body="";
  function line(d,color,style=""){return wire(d,color,style);}
  const arrow=(d,color)=>line(d,color,'marker-end="url(#array-trace-arrow)"');
  body+='<defs><marker id="array-trace-arrow" viewBox="0 0 7 7" refX="6" refY="3.5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L7 3.5L0 7Z" fill="context-stroke"/></marker></defs>';
  for(let k=0;k<8;k++)body+=label(resultX(k),18,"k"+k,center);
  for(const [j,cells] of model.stages.entries()){
    const y=rowY(j);
    for(const cell of cells){
      const {k}=cell,x=resultX(k);
      if(j<3){
        const beforeStart=j+1,beforeEnd=j+4;
        if(k>=beforeStart&&k<=beforeEnd){
          const traced=key(j,k)===key(highlighted.row,highlighted.col);
          const color=traced?teal:muted;
          body+=arrow(`M${x} ${y+13}v24`,color);
        }else outputLinks.push({k,x,y});
        if(j>0) {
          const traced=key(j,k)===key(highlighted.row,highlighted.col);
          const color=traced?orange:muted;
          body+=arrow(`M${x-9} ${y+13}v6l-35 20`,color);
        }
      }else if(k===3)outputLinks.push({k,x,y});
      else body+=arrow(`M${x} ${y+13}v17`,muted);
      if(j===3)body+=arrow(`M${x-9} ${y+13}v6l-36 11`,muted);
    }
  }
  for(const {k,x,y} of outputLinks){
    body+=arrow(`M${x} ${y+13}h18v12`,teal)+label(x+19,y+44,"P"+k+" = "+model.known[k],center+' font-size="12"');
  }
  for(const [j,cells] of model.stages.entries())for(const cell of cells){
    const x=resultX(cell.k),y=rowY(j);
    const active=j===highlighted.row&&cell.k===highlighted.col;
    if(active)body+=arrow(`M${x+23} ${y-23}v23h-6`,teal)+label(x+32,y-27,"PP",center+' font-size="12"');
    const style=active?'fill="#e2eee7" stroke="#087366"':'fill="#f9f6ee" stroke="#9ab2a8"';
    body+=`<rect x="${x-16}" y="${y-13}" width="32" height="26" ${style}/>`+
      label(x,y+5,j?"FA":"AND",center+' font-size="13"');
  }
  const target=model.stages[2].find(c=>c.k===3);
  body+='<rect x="35" y="240" width="181" height="29" fill="#e2eee7" stroke="#087366"/>';
  body+=label(125,260,"CPA → P[7:4]",center);
  body+=label(12,288,"Row 2, k3: PP="+target.p+" · S in="+target.sIn+" · C in="+target.cIn);
  body+=label(12,312,"S="+target.s+" ↓ k3 (same weight)", 'fill="'+teal+'"')+
    label(12,336,"Carry="+target.c+" ↙ k4 (twice the weight)",'fill="'+orange+'"');
  return {graphic:svg(450,351,"Unsigned rectangular multiplier: sum to same weight and carry to next weight",body),data:model};
}
