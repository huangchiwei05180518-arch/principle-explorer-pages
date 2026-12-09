function positive(...xs){if(!xs.every(x=>Number.isFinite(x)&&x>0))throw new RangeError('正的有限溫度與熱容量才有效');}
export function transfer(t1,t2,q){positive(t1,t2);if(!Number.isFinite(q))throw new RangeError('熱量須有限');const s1=-q/t1,s2=q/t2,total=s1+s2;return {s1,s2,total,allowed:total>=-1e-12,equilibrium:t1===t2};}
export function warm(C,ti,tf){positive(C,ti,tf);return C*Math.log(tf/ti);}
export function equilibrate(C1,t1,C2,t2){positive(C1,t1,C2,t2);const tf=(C1*t1+C2*t2)/(C1+C2),s1=warm(C1,t1,tf),s2=warm(C2,t2,tf);return {tf,s1,s2,total:s1+s2};}
export function carnotEntropy(th,tc,qh){positive(th,tc,qh);if(th<=tc)throw new RangeError('熱源需高於冷源');const qc=qh*tc/th;return {qc,work:qh-qc,hot:-qh/th,cold:qc/tc,total:-qh/th+qc/tc};}
