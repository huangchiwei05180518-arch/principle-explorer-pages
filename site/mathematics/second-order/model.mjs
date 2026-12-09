export function valid(n){if(!Number.isInteger(n)||n<0||n>200)throw new RangeError('integer 0..200 required');}
export function exact(n){valid(n);let p=1n,q=1n;if(n===0)return p;for(let i=2;i<=n;i++)[p,q]=[q,p+q];return q;}
export const phi=(1+Math.sqrt(5))/2,psi=(1-Math.sqrt(5))/2;
export function approximate(n){valid(n);return (phi**(n+1)-(psi**(n+1)))/Math.sqrt(5);}
// Exact arithmetic in Q(sqrt(5)): numerator pair divided by 2^k.
export function radicalExact(n){valid(n);let u=1n,v=0n;for(let i=0;i<n+1;i++)[u,v]=[u+5n*v,u+v];const den=2n**BigInt(n);if(v%den!==0n)throw new Error('unexpected noninteger');return v/den;}
export function correction(n){valid(n);return -(psi**(n+1))/Math.sqrt(5);}
