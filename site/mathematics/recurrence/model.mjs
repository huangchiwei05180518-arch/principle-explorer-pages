function valid(n,max){if(!Number.isInteger(n)||n<0||n>max)throw new RangeError(`n must be an integer from 0 to ${max}`);}
export function counts(n){valid(n,100);const a=[1n];if(n>0)a.push(1n);for(let i=2;i<=n;i++)a.push(a[i-1]+a[i-2]);return a;}
export function paths(n){valid(n,8);if(n===0)return [[]];const result=[];for(const last of [1,2])if(n>=last)for(const prefix of paths(n-last))result.push([...prefix,last]);return result;}
export function split(n){valid(n,8);const all=paths(n);return {empty:all.filter(p=>!p.length),one:all.filter(p=>p.at(-1)===1),two:all.filter(p=>p.at(-1)===2)};}
export function triangular(n){valid(n,100);return BigInt(n)*BigInt(n+1)/2n;}
export function prediction(n,value){valid(n,8);const s=String(value).trim();if(s.length>8||!/^\d+$/.test(s))return {valid:false,correct:false};return {valid:true,correct:BigInt(s)===counts(n).at(-1)};}
