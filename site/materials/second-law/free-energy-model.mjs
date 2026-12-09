const finite=(...xs)=>xs.every(Number.isFinite);
export function ledger(T,dU,dS,pv=0){if(!finite(T,dU,dS,pv)||T<=0)throw new RangeError('finite values and T > 0 required');const heat=dU+pv;const bath=-heat/T;return {heat,bath,total:dS+bath,potential:heat-T*dS,kind:Math.abs(heat-T*dS)<1e-9?'zero':heat-T*dS<0?'down':'up'};}
export function toy(T){if(!Number.isFinite(T)||T<200||T>800)throw new RangeError('200 <= T <= 800');return ledger(T,1200,3);}
export function well(x){if(!Number.isFinite(x)||x<0||x>1)throw new RangeError('0 <= x <= 1');return 1000*(x-.35)**2;}
