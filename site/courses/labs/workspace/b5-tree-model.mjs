export function unsignedDots(a,b,width){
  if(!Number.isInteger(width)||width<2||width>12||
    ![a,b].every(value=>Number.isInteger(value)&&value>=0&&value<2**width))
    throw new RangeError("Expected two unsigned 2–12-bit words");
  const columns=Array.from({length:2*width},()=>[]);
  for(let j=0;j<width;j++)for(let i=0;i<width;i++)
    columns[i+j].push((a>>i&1)&(b>>j&1));
  return columns;
}

export function daddaTargets(height){
  let h=2;
  const targets=[];
  while(h<height){
    targets.unshift(h);
    h=Math.floor(3*h/2);
  }
  return targets;
}

export function daddaMultiply(a,b,width){
  return reduceDadda(unsignedDots(a,b,width));
}

function reduceDadda(initial){
  const targets=daddaTargets(Math.max(...initial.map(column=>column.length)));
  let columns=initial;
  const stages=targets.map(target=>{
    const source=columns;
    const next=source.map(()=>[]);
    const counters=[];
    source.forEach((values,column)=>{
      const queue=[...values];
      while(queue.length+next[column].length>target){
        const excess=queue.length+next[column].length-target;
        const count=excess>1?3:2;
        if(queue.length<count||column===next.length-1)throw Error("Invalid counter schedule");
        const inputs=queue.splice(0,count);
        const total=inputs.reduce((sum,value)=>sum+value,0);
        const sum=total&1, carry=total>>1;
        counters.push({column,inputs,sum,carry});
        next[column].push(sum);
        next[column+1].push(carry);
      }
      next[column].push(...queue);
    });
    columns=next;
    return {target,counters,heights:next.map(group=>group.length),columns:next};
  });
  const finalRows=[0,1].map(i=>columns.reduce((word,col,j)=>word+(col[i]??0)*2**j,0));
  return {initial,stages,finalRows,product:finalRows[0]+finalRows[1]};
}

export function wallaceMultiply(a,b,width){
  const initial=unsignedDots(a,b,width);
  let rows=Array.from({length:width},(_,j)=>Array.from({length:2*width},(_,column)=>
    column>=j&&column<j+width?(a>>(column-j)&1)&(b>>j&1):null));
  const stages=[];
  while(rows.length>2){
    const next=[];
    const counters=[];
    for(let i=0;i<rows.length;i+=3){
      const group=rows.slice(i,i+3);
      if(group.length<3){
        next.push(...group);
        break;
      }
      const sum=Array(2*width).fill(null);
      const carry=Array(2*width).fill(null);
      for(let column=0;column<sum.length;column++){
        const inputs=group.map(row=>row[column]).filter(value=>value!==null);
        if(!inputs.length)continue;
        const total=inputs.reduce((s,n)=>s+n,0);
        sum[column]=total&1;
        if(inputs.length>1){
          if(column+1>=sum.length)throw Error("Unexpected column above product width");
          carry[column+1]=total>>1;
          counters.push({column,inputs,sum:sum[column],carry:carry[column+1]});
        }
      }
      next.push(sum,carry);
    }
    rows=next;
    const columns=rows[0].map((_,column)=>rows.map(row=>row[column]).filter(value=>value!==null));
    stages.push({heights:columns.map(col=>col.length),columns,counters});
  }
  const finalRows=rows.map(row=>row.reduce((total,value,column)=>total+(value??0)*2**column,0));
  return {initial,stages,finalRows,product:finalRows[0]+finalRows[1]};
}

export function daddaMac(a,b,width,accumulator){
  if(!Number.isInteger(accumulator)||accumulator<0||accumulator>=2**(2*width))
    throw new RangeError("Expected an unsigned double-width accumulator");
  const initial=unsignedDots(a,b,width);
  for(let bit=0;bit<2*width;bit++)initial[bit].push(accumulator>>bit&1);
  initial.push([]);
  return reduceDadda(initial);
}

export function counter42(inputs,transferIn){
  const top=inputs[0]+inputs[1]+inputs[2];
  const transferOut=top>>1;
  const lower=(top&1)+inputs[3]+transferIn;
  return {upperSum:top&1,transferOut,sum:lower&1,carry:lower>>1};
}
