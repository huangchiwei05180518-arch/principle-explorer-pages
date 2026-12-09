import {edgeTime,simulate} from '../cmos/a6/dff-model.mjs';

export const modes=Object.freeze({
 reference:{offset:0,guide:'D 先穩定為 1，量 CLK 上升到 Q 上升的時間。'},
 setup:{offset:-5,guide:'設定 D 上升緣在 CLK 之前幾 ps；負值表示 D 在 CLK 之後才上升。'},
 hold:{offset:6,guide:'設定 D 在 CLK 之後幾 ps 下降；負值表示 D 提早下降。'},
});
let sharedReference;
export function timingSettings(mode,offset){
 if(!Object.hasOwn(modes,mode)||!Number.isInteger(offset)||offset< -20||offset>40)throw Error('偏移量須是 −20 到 40 ps 的整數');
 return {mode,offset:mode==='reference'?0:offset,
  rise:mode==='setup'?edgeTime-offset:1650,fall:mode==='hold'?edgeTime+offset:null};
}
export async function runA6Timing(mode='reference',offset=0){
 const settings=timingSettings(mode,offset);
 sharedReference ||= simulate(1650).catch(e=>{sharedReference=undefined;throw e;});
 const reference=await sharedReference;
 const wave=mode==='reference'?reference:await simulate(settings.rise,settings.fall);
 const limit=reference.delay*1.10;
 const passed=wave.delay!==null&&wave.qHighThroughout&&wave.stored>=1.62&&wave.delay<=limit;
 return {wave,reference,limit,passed,settings};
}
