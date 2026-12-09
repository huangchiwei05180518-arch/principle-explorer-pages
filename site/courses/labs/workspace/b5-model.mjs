const width=4, outWidth=2*width, mask=(1<<outWidth)-1;
const bit=(word,index)=>(word>>index)&1;
export const decode=word=>word>=8?word-16:word;
export const binary=(word,n=8)=>word.toString(2).padStart(n,"0");

function fullAdd(a,b,c){
  return {sum:a^b^c,carry:(a&b)|(a&c)|(b&c)};
}
function pack(bits){
  return bits.reduce((word,digit,index)=>word+(digit<<index),0);
}
export function compress(words){
  const columns=Array.from({length:outWidth},(_,index)=>fullAdd(...words.map(word=>bit(word,index))));
  return {inputs:words,sum:pack(columns.map(column=>column.sum)),
    carry:pack(columns.map(column=>column.carry))<<1,columns};
}

export function multiply(a,b,signed){
  const cells=Array.from({length:width},(_,j)=>Array.from({length:width},(_,i)=>{
    const product=bit(a,i)&bit(b,j);
    const inverted=signed && ((i===width-1)!==(j===width-1));
    return {i,j,column:i+j,product,inverted,value:inverted?1-product:product};
  }));
  const rows=cells.map(row=>row.reduce((word,cell)=>word+(cell.value<<cell.column),0));
  const correction=signed?(1<<width)+(1<<(outWidth-1)):0;
  const queue=[...rows];
  if(signed)queue.push(correction);
  const stages=[];
  while(queue.length>2){
    const stage=compress(queue.splice(0,3));
    stages.push(stage);
    queue.unshift(stage.sum,stage.carry&mask);
  }
  const sum=(queue[0]+queue[1])&mask;
  return {a,b,signed,cells,rows,correction,stages,finalRows:queue,sum,
    product:signed && sum>=128?sum-256:sum};
}
