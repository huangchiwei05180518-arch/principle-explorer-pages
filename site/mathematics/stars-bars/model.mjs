function check(n){if(!Number.isInteger(n)||n<0||n>100)throw Error('Expected integer 0..100');}
export function choose(n,k){check(n);check(k);if(k>n)return 0n;let a=1n;for(let i=1;i<=k;i++)a=a*BigInt(n-i+1)/BigInt(i);return a;}
export function count(n,k,positive=false){check(n);check(k);if(n===0)return k===0?1n:0n;if(positive)return k<n?0n:choose(k-1,n-1);return choose(k+n-1,n-1);}
export function encode(xs){if(!Array.isArray(xs))throw Error('Expected tuple');xs.forEach(check);return xs.map(x=>'*'.repeat(x)).join('|');}
export function decode(text,n,k){check(n);check(k);if(typeof text!=='string'||text.length>199||/[^*|]/.test(text))throw Error('Use only * and |');if(n===0){if(k===0&&text==='')return[];throw Error('No boxes available');}const chunks=text.split('|');if(chunks.length!==n||chunks.reduce((s,c)=>s+c.length,0)!==k)throw Error('Wrong star/bar counts');return chunks.map(s=>s.length);}
export function enumerate(n,k){check(n);check(k);if(n>5||k>8)throw Error('Enumeration limit');if(n===0)return k===0?[[]]:[];const out=[];function step(p,left){if(p.length===n-1){out.push([...p,left]);return;}for(let x=0;x<=left;x++)step([...p,x],left-x);}step([],k);return out;}
export function lowerBoundCount(k,bounds){check(k);bounds.forEach(check);const left=k-bounds.reduce((a,b)=>a+b,0);return left<0?0n:count(bounds.length,left);}
