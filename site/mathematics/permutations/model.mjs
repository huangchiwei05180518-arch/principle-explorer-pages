function integer(n){if(!Number.isInteger(n)||n<0||n>100)throw Error('數目須為0到100的整數');}
export function factorial(n){integer(n);let v=1n;for(let i=2;i<=n;i++)v*=BigInt(i);return v;}
export function permutations(n,k){integer(n);integer(k);if(k>n)return 0n;let p=1n;for(let i=0;i<k;i++)p*=BigInt(n-i);return p;}
export function combinations(n,k){integer(n);integer(k);return k>n?0n:permutations(n,k)/factorial(k);}
export function words(n,k){integer(n);integer(k);return BigInt(n)**BigInt(k);}
export function multisetPermutations(counts){counts.forEach(integer);let n=counts.reduce((a,b)=>a+b,0);integer(n);return factorial(n)/counts.reduce((a,b)=>a*factorial(b),1n);}
export function enumerate(n,k,repeat=false){integer(n);integer(k);if(n>6||k>4)throw Error('列舉限n≤6、k≤4');const out=[];function walk(p){if(p.length===k){out.push(p);return;}for(let i=0;i<n;i++)if(repeat||!p.includes(i))walk([...p,i]);}walk([]);return out;}
export function groupLists(lists){const m=new Map();for(const list of lists){const key=JSON.stringify([...list].sort((a,b)=>a-b));if(!m.has(key))m.set(key,{members:JSON.parse(key),lists:[]});m.get(key).lists.push(list);}return [...m.values()];}
