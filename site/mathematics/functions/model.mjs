export function analyze(A,B,pairs){
 const rows=A.map(a=>[...new Set(pairs.filter(p=>p[0]===a).map(p=>p[1]))]);
 const outside=pairs.some(([a,b])=>!A.includes(a)||!B.includes(b));
 const missing=A.filter((_,i)=>rows[i].length===0),multiple=A.filter((_,i)=>rows[i].length>1);
 const isFunction=!outside&&!missing.length&&!multiple.length;
 const image=B.filter(b=>pairs.some(p=>p[1]===b));
 const collisions=B.filter(b=>new Set(pairs.filter(p=>p[1]===b).map(p=>p[0])).size>1);
 return {isFunction,missing,multiple,outside,image,collisions,unhit:B.filter(b=>!image.includes(b)),injective:isFunction?collisions.length===0:null,surjective:isFunction?image.length===B.length:null,bijective:isFunction?collisions.length===0&&image.length===B.length:null};
}
export function preimage(A,pairs,T){return A.filter(a=>pairs.some(([x,y])=>x===a&&T.includes(y)));}
export function compose(A,B,C,f,g){if(!analyze(A,B,f).isFunction||!analyze(B,C,g).isFunction)throw Error('兩段必須是指定集合間的全函數');return A.map(a=>[a,g.find(p=>p[0]===f.find(p=>p[0]===a)[1])[1]]);}
export function inverse(A,B,f){if(!analyze(A,B,f).bijective)throw Error('不是雙射，不能定義整個對應域上的逆函數');return B.map(b=>[b,f.find(p=>p[1]===b)[0]]);}
