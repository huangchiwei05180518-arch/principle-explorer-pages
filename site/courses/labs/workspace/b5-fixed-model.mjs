export function canonicalDigits(value){
  if(!Number.isInteger(value)||Math.abs(value)>65535)throw new RangeError("Expected an integer with magnitude at most 65535");
  const sign=value<0?-1:1;
  const digits=[];
  let remaining=Math.abs(value);
  do{
    const digit=remaining%2===0?0:2-remaining%4;
    digits.push(digit===0?0:digit*sign);
    remaining=(remaining-digit)/2;
  }while(remaining>0);
  return digits;
}

const table=Uint8Array.from({length:256},(_,address)=>(address>>4)*(address&15));
export function lookupMultiplier8(a,b){
  if(![a,b].every(x=>Number.isInteger(x)&&x>=0&&x<=255))throw new RangeError("Expected unsigned 8-bit operands");
  const aNibbles=[a&15,a>>4],bNibbles=[b&15,b>>4];
  const parts=aNibbles.flatMap((a,i)=>bNibbles.map((b,j)=>{
    const address=(a<<4)|b;
    return {i,j,address,stored:table[address],weight:2**(4*(i+j))};
  }));
  return {parts,product:parts.reduce((total,part)=>total+part.stored*part.weight,0)};
}

export function logMultiplier8(fractionBits){
  if(!Number.isInteger(fractionBits)||fractionBits<2||fractionBits>7)
    throw new RangeError("Expected 2–7 fractional logarithm bits");
  const scale=2**fractionBits;
  const log=Uint16Array.from({length:256},(_,value)=>value?Math.round(Math.log2(value)*scale):0);
  const codes=2*log[255]+1;
  const inverse=Uint8Array.from({length:codes},(_,index)=>Math.min(255,Math.round(2**(index/scale)/256)));
  const bitsNeeded=highest=>Math.floor(Math.log2(highest))+1;
  return {
    logBits:bitsNeeded(log[255]),
    inverseWords:codes,
    inverseAddressBits:bitsNeeded(codes-1),
    multiply(a,b){
      if(![a,b].every(x=>Number.isInteger(x)&&x>=0&&x<=255))throw new RangeError("Expected unsigned 8-bit operands");
      const exact=a*b;
      const exactRounded=Math.round(exact/256);
      if(!exact)return {codeA:null,codeB:null,sum:null,exact,exactRounded,estimated:0};
      const sum=log[a]+log[b];
      return {codeA:log[a],codeB:log[b],sum,exact,exactRounded,estimated:inverse[sum]};
    }
  };
}
