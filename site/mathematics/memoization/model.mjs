function valid(n,max=10){if(!Number.isInteger(n)||n<0||n>max)throw new RangeError('nonnegative integer within display limit required');}
export function trace(n,mode){valid(n);if(!['naive','memo','table'].includes(mode))throw new RangeError('unknown mode');let events=[],requests=0,adds=0,hits=0;const cache=new Map();
function emit(text){events.push({text,requests,adds,hits,cache:[...cache].sort((a,b)=>a[0]-b[0]).map(([k,v])=>[k,String(v)])});}
function call(k){requests++;emit(`請求 a${k}`);if(mode==='memo'&&cache.has(k)){hits++;emit(`命中：a${k} = ${cache.get(k)}，不再展開`);return cache.get(k);}let value;if(k<2){value=1n;emit(`起點 a${k} = 1`);}else{const left=call(k-1),right=call(k-2);value=left+right;adds++;emit(`合併 a${k} = ${left} + ${right} = ${value}`);}if(mode==='memo'){cache.set(k,value);emit(`記下 a${k} = ${value}`);}return value;}
let value;if(mode==='table'){for(let k=0;k<=n;k++){value=k<2?1n:cache.get(k-1)+cache.get(k-2);if(k>=2)adds++;cache.set(k,value);emit(`填入 a${k} = ${value}${k>=2?'（前兩格相加）':'（起點）'}`);}}else value=call(n);
return {value:String(value),requests,adds,hits,events};}
export function expected(n){valid(n,100);let a=1n,b=1n;for(let k=2;k<=n;k++){[a,b]=[b,a+b];}return n===0?1n:b;}
export function naiveCounts(n){valid(n,100);const a=expected(n);return {requests:2n*a-1n,adds:a-1n};}
export function checkGuess(n,mode,raw){const s=String(raw).trim();if(s.length>8||!/^\d+$/.test(s))return {valid:false,correct:false};return {valid:true,correct:BigInt(s)===BigInt(trace(n,mode).adds)};}
