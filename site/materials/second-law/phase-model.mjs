// Original bulk two-phase toy model, fixed pressure, near Tm; no kinetic evolution.
export const PARAMETERS=Object.freeze({Tm:1000,L:10000,n:2,Tmin:900,Tmax:1100});
export function evaluate(T,x,n=PARAMETERS.n){
 if(![T,x,n].every(Number.isFinite)||T<PARAMETERS.Tmin||T>PARAMETERS.Tmax||x<0||x>1||n<=0)throw new RangeError('模型要求900≤T≤1100 K、0≤x≤1、n>0。');
 const {Tm,L}=PARAMETERS, ds=L/Tm,dg=L-T*ds, relativeG=n*x*dg;
 return {T,x,n,ds,dg,relativeG,solid:n*(1-x),liquid:n*x,equilibrium:dg>0?'solid':dg<0?'liquid':'coexist',slope:n*dg};
}
export function transfer(T,x,dx,n=PARAMETERS.n){
 const before=evaluate(T,x,n),after=evaluate(T,x+dx,n);
 return {before,after,deltaG:n*dx*before.dg};
}
export function coexistenceHeat(n,dx){if(!Number.isFinite(n)||n<=0||!Number.isFinite(dx)||Math.abs(dx)>1)throw new RangeError('不合法的物質量或相份額變化');return n*PARAMETERS.L*dx;}
