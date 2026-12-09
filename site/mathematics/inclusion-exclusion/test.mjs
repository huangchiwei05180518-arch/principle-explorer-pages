import assert from 'node:assert/strict';import{analyze,bounded,choose}from'./model.mjs';
let trials=0;for(let n=0;n<=5;n++)for(let code=0;code<8**n;code++){let x=code,m=[];for(let j=0;j<n;j++){m.push(x%8);x=Math.floor(x/8);}const a=analyze(m);assert.equal(a.union,m.filter(x=>x!==0).length);assert.equal(a.outside,m.filter(x=>x===0).length);assert.equal(a.exactlyTwo,m.filter(x=>[3,5,6].includes(x)).length);for(let s=1;s<8;s++)assert.equal(a.intersections[s],m.filter(x=>(x&s)===s).length);trials++;}
function brute(n,b){if(!b.length)return n===0?1:0;let s=0;for(let x=0;x<=Math.min(n,b[0]);x++)s+=brute(n-x,b.slice(1));return s;}
let boundsTests=0;for(let k=1;k<=4;k++)for(let mask=0;mask<4**k;mask++){let x=mask,b=[];for(let j=0;j<k;j++){b.push(x%4);x=Math.floor(x/4);}for(let n=0;n<=12;n++){assert.equal(bounded(n,b),brute(n,b));boundsTests++;}}
for(let r=1;r<=30;r++){let s=0;for(let j=1;j<=r;j++)s+=(j%2?1:-1)*choose(r,j);assert.equal(s,1);}
assert.equal(bounded(8,[3,3,3]),3);assert.equal(bounded(5,[2,2,2]),3);assert.equal(bounded(4,[1,2,3]),5);assert.equal(bounded(0,[0,0,0]),1);assert.equal(bounded(1,[0,0,0]),0);
for(const m of [[8],[-1],[1.5],Array(101).fill(0)])assert.throws(()=>analyze(m),RangeError);assert.throws(()=>bounded(-1,[1]),RangeError);assert.throws(()=>bounded(1,[]),RangeError);
console.log(`PASS ${trials} membership arrays, ${boundsTests} bounded compositions, 30 elementwise identities, examples and invalid inputs`);
