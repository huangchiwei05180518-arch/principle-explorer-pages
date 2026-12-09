function valid(n,c,s){if(!Number.isInteger(n)||n<0||n>200||!Number.isSafeInteger(c)||!Number.isSafeInteger(s))throw new RangeError('n integer0..200; c,s safe integers');}
export function sequence(n,c=1,s=1){valid(n,c,s);let a=BigInt(s),b=a;const C=BigInt(c);if(n===0)return a;for(let k=2;k<=n;k++)[a,b]=[b,a+b+C];return b;}
export function stair(n){valid(n,0,0);let u=1n,v=0n;for(let k=0;k<n+1;k++)[u,v]=[u+5n*v,u+v];const d=2n**BigInt(n);if(v%d)throw new Error('noninteger');return v/d;}
export function shifted(n,c=1,s=1){valid(n,c,s);return (BigInt(s)+BigInt(c))*stair(n)-BigInt(c);}
export function rows(n,c=1,s=1){valid(n,c,s);return Array.from({length:n+1},(_,k)=>({n:k,x:sequence(k,c,s),y:sequence(k,c,s)+BigInt(c),a:stair(k)}));}
