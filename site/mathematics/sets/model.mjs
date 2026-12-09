export const U=[1,2,3,4,5,6];
export function operation(a,b,op){if(!['union','intersection','difference','complement'].includes(op))throw new RangeError('未知集合運算：'+op);return U.filter(x=>op==='union'?a.includes(x)||b.includes(x):op==='intersection'?a.includes(x)&&b.includes(x):op==='difference'?a.includes(x)&&!b.includes(x):!a.includes(x));}
export function powerset(a){return Array.from({length:2**a.length},(_,m)=>a.filter((_,i)=>m&(1<<i)));}
export const fmt=a=>a.length?`{${a.join(', ')}}`:'∅';
