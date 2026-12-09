export function boothGroups(word,width,{signed=true,radix=4}={}){
  if(!Number.isInteger(width)||width<2||width>12||!Number.isInteger(word)||word<0||word>=2**width)
    throw new RangeError("Expected a 2–12-bit multiplier word");
  if(radix!==2&&radix!==4)throw new RangeError("Expected radix 2 or 4");
  const stride=radix===2?1:2;
  const sign=signed?(word>>(width-1))&1:0;
  const bit=index=>index<0?0:index>=width?sign:(word>>index)&1;
  const length=width+Number(!signed);
  return Array.from({length:Math.ceil(length/stride)},(_,index)=>{
    const shift=index*stride;
    const hi=shift+stride-1;
    const positions=Array.from({length:stride+1},(_,j)=>hi-j);
    const bits=positions.map(bit);
    const digit=radix===2?bits[1]-bits[0]:bits[2]+bits[1]-2*bits[0];
    return {positions,bits,shift,digit};
  });
}

export function boothProduct(multiplicand,word,width,options){
  if(!Number.isSafeInteger(multiplicand)||Math.abs(multiplicand)>=2**12)
    throw new RangeError("Expected an integer multiplicand with magnitude below 4096");
  const groups=boothGroups(word,width,options).map(group=>({
    ...group,multiple:multiplicand*group.digit,contribution:multiplicand*group.digit*2**group.shift,
  }));
  return {groups,product:groups.reduce((total,group)=>total+group.contribution,0)};
}

export function boothTrace(multiplicand,word,width,options){
  const {groups,product}=boothProduct(multiplicand,word,width,options);
  const resultWidth=2*width;
  const modulus=2**resultWidth;
  const wrap=n=>((n%modulus)+modulus)%modulus;
  let accumulated=0;
  const rows=groups.map(group=>({
    ...group,accumulated:accumulated+=group.contribution,encoded:wrap(group.contribution)
  }));
  const pending=rows.map(group=>group.encoded);
  const stages=[];
  while(pending.length>2){
    const [a,b,c]=pending.splice(0,3);
    const sum=a^b^c;
    const carry=wrap(((a&b)|(a&c)|(b&c))*2);
    pending.unshift(sum,carry);
    stages.push({inputs:[a,b,c],sum,carry});
  }
  return {rows,product,resultWidth,stages,finalRows:pending,encoded:wrap(pending.reduce((total,value)=>total+value,0))};
}
