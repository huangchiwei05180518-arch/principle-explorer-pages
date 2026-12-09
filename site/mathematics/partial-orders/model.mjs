export const divides=(a,b)=>b%a===0;
export function orderInfo(A,le,pair=[]){
 const lt=(a,b)=>a!==b&&le(a,b);
 const minimal=A.filter(x=>!A.some(y=>lt(y,x))),maximal=A.filter(x=>!A.some(y=>lt(x,y)));
 const least=A.filter(x=>A.every(y=>le(x,y))),greatest=A.filter(x=>A.every(y=>le(y,x)));
 const covers=A.flatMap(a=>A.filter(b=>lt(a,b)&&!A.some(c=>lt(a,c)&&lt(c,b))).map(b=>[a,b]));
 const lower=pair.length?A.filter(x=>pair.every(y=>le(x,y))):[];
 const upper=pair.length?A.filter(x=>pair.every(y=>le(y,x))):[];
 const glb=lower.filter(x=>lower.every(y=>le(y,x))),lub=upper.filter(x=>upper.every(y=>le(x,y)));
 return {minimal,maximal,least,greatest,covers,lower,upper,glb,lub};
}
