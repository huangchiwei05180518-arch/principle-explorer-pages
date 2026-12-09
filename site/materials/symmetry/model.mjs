export const ops={E:{name:'恆等 E',m:[[1,0],[0,1]]},R:{name:'逆時針90° R',m:[[0,-1],[1,0]]},C2:{name:'旋轉180° C₂',m:[[-1,0],[0,-1]]},Mx:{name:'對 x 軸鏡射 Mₓ',m:[[1,0],[0,-1]]},My:{name:'對 y 軸鏡射 Mᵧ',m:[[-1,0],[0,1]]},Md:{name:'對 y=x 鏡射 M𝒹',m:[[0,1],[1,0]]}};
export const apply=(m,p)=>m.map(row=>row.reduce((s,x,i)=>s+x*p[i],0));
export const multiply=(a,b)=>a.map(row=>b[0].map((_,j)=>row.reduce((s,x,k)=>s+x*b[k][j],0)));
export const det2=m=>m[0][0]*m[1][1]-m[0][1]*m[1][0];
export function motif(same=false){return[{p:[1,0],s:'A',id:'1'},{p:[0,1],s:same?'A':'B',id:'2'},{p:[-1,0],s:'A',id:'3'},{p:[0,-1],s:same?'A':'B',id:'4'}];}
export function preserve(points,m,labels=true){const key=q=>q.p.map(x=>Math.abs(x)<1e-9?0:x).join(',')+(labels?':'+q.s:'');return points.map(key).sort().join('|')===points.map(q=>key({...q,p:apply(m,q.p)})).sort().join('|');}
export const group={E:[[1,0,0],[0,1,0],[0,0,1]],C2:[[-1,0,0],[0,-1,0],[0,0,1]],sxz:[[1,0,0],[0,-1,0],[0,0,1]],syz:[[-1,0,0],[0,1,0],[0,0,1]]};
export const groupProduct=(a,b)=>{const c=JSON.stringify(multiply(group[a],group[b]));return Object.keys(group).find(k=>JSON.stringify(group[k])===c);};
