export const glide=([x,y])=>[x+.5,-y];
export function screw([x,y,z],n=2,p=1){const a=2*Math.PI/n;return [Math.cos(a)*x-Math.sin(a)*y,Math.sin(a)*x+Math.cos(a)*y,z+p/n]}
export function orbit(fn,point,steps){const out=[point];for(let i=0;i<steps;i++)out.push(fn(out.at(-1)));return out}
export const mod1=x=>((x%1)+1)%1;
