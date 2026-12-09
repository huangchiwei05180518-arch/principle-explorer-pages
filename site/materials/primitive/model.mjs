export const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
export const det3=([a,b,c])=>a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);
export const fccVectors=a=>[[0,a/2,a/2],[a/2,0,a/2],[a/2,a/2,0]];
export function neighbors(kind){if(!['square','triangular'].includes(kind))throw new RangeError('unknown lattice');const n=kind==='square'?4:6;return Array.from({length:n},(_,i)=>[Math.cos(2*Math.PI*i/n),Math.sin(2*Math.PI*i/n)]);}
export function clip(poly,v){const c=dot(v,v)/2,out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],fa=dot(a,v)-c,fb=dot(b,v)-c;if(fa<=1e-10)out.push(a);if((fa>1e-10)!==(fb>1e-10)){const t=fa/(fa-fb);out.push(a.map((x,j)=>x+t*(b[j]-x)));}}return out;}
export function cell(kind,steps){const ns=neighbors(kind);let p=[[-1.6,-1.6],[1.6,-1.6],[1.6,1.6],[-1.6,1.6]];for(const v of ns.slice(0,Math.max(0,Math.min(ns.length,steps))))p=clip(p,v);return p;}
export const area=p=>Math.abs(p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0))/2;
export function lattice(kind){const b=kind==='square'?[0,1]:[.5,Math.sqrt(3)/2],out=[];for(let i=-3;i<=3;i++)for(let j=-3;j<=3;j++){const p=[i+j*b[0],j*b[1]];if(p.every(x=>Math.abs(x)<=1.55))out.push(p);}return out;}

// A point belongs to the current intersection only if every comparison so far passes.
export const probe=Object.freeze([.25,.75]);
export function tracePoint(point,ns,step){
 const distance2=(a,b)=>a.reduce((sum,x,i)=>sum+(x-b[i])**2,0);
 const origin2=distance2(point,[0,0]), seen=ns.slice(0,step);
 const first=seen.findIndex(r=>distance2(point,r)+1e-10<origin2);
 const neighbor2=seen.length?distance2(point,seen.at(-1)):null;
 return {origin2,neighbor2,firstExcluded:first<0?null:first+1,
  current:neighbor2===null?'none':Math.abs(neighbor2-origin2)<=1e-10?'tie':origin2<neighbor2?'origin':'neighbor'};
}
