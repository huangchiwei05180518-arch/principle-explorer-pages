export const bit=(value,index)=>(value>>index)&1;
export const bits=(value,width)=>value.toString(2).padStart(width,"0");
export const hex=value=>"0x"+value.toString(16).toUpperCase().padStart(2,"0");

export function addSub(a,b,subtract){
  const effectiveB=b^(subtract?15:0);
  const carry=[Number(subtract)];
  let sum=0;
  for(let i=0;i<4;i++){
    const aa=bit(a,i),bb=bit(effectiveB,i),before=carry[i];
    sum|=(aa^bb^before)<<i;
    carry.push((aa&bb)|((aa^bb)&before));
  }
  return {a,b,subtract,effectiveB,sum,carry,borrow:subtract?1-carry[4]:0,overflow:carry[3]^carry[4]};
}

export function compress(a,b,c){
  const sumRow=a^b^c;
  const carryRow=(a&b)|(a&c)|(b&c);
  return {a,b,c,sumRow,carryRow,shifted:carryRow<<1,sum:sumRow+(carryRow<<1)};
}

export const carryCases={
  select:{a:0x5F,b:0x21,cin:0,label:"0x5F + 0x21"},
  skip:{a:0x0A,b:0x05,cin:1,label:"0x0A + 0x05 + 1"},
  generate:{a:0x0F,b:0x01,cin:0,label:"0x0F + 0x01"},
};
const merge=(hi,lo)=>({lo:lo.lo,hi:hi.hi,p:hi.p&lo.p,g:hi.g|(hi.p&lo.g)});
const apply=(group,cin)=>group.g|(group.p&cin);

export function fastCarry({a,b,cin}){
  const start=Array.from({length:8},(_,i)=>({lo:i,hi:i,p:bit(a,i)^bit(b,i),g:bit(a,i)&bit(b,i)}));
  const levels=[start];
  for(const distance of [1,2,4]){
    const last=levels.at(-1);
    levels.push(last.map((hi,i)=>i>=distance?merge(hi,last[i-distance]):hi));
  }
  const group=levels.at(-1), low=group[3];
  const c4=apply(low,cin), c8=apply(group[7],cin);
  let sum=0;
  for(let i=0;i<8;i++){
    const entering=i===0?cin:apply(group[i-1],cin);
    sum|=(start[i].p^entering)<<i;
  }
  const high=(a>>4)+(b>>4);
  return {a,b,cin,low,c4,c8,sum,high0:high&15,high1:(high+1)&15,levels};
}
