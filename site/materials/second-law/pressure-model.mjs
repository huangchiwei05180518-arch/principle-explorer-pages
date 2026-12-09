// Local bulk coexistence model: constant phase entropy/volume differences, not kinetic simulation.
export const MODEL=Object.freeze({T0:1000,P0:20e6,ds:10,dv:2e-6,Tmin:996,Tmax:1004,Pmin:10e6,Pmax:30e6});
export function state(T,P,kind='expand'){
 if(!Number.isFinite(T)||!Number.isFinite(P)||T<MODEL.Tmin||T>MODEL.Tmax||P<MODEL.Pmin||P>MODEL.Pmax||!['expand','contract'].includes(kind))throw new RangeError('模型限制996–1004 K、10–30 MPa，需指定膨脹或收縮模型');
 const dv=kind==='expand'?MODEL.dv:-MODEL.dv, dT=T-MODEL.T0,dP=P-MODEL.P0;
 const thermal=-MODEL.ds*dT,pressure=dv*dP,dg=thermal+pressure,Tm=MODEL.T0+dv/MODEL.ds*dP;
 const sign=Math.abs(dg)<1e-8?'coexist':dg>0?'solid':'liquid';
 return {T,P,kind,dv,thermal,pressure,dg,Tm,sign,slope:dv/MODEL.ds};
}
