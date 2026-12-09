import {variants,project847Pass} from './fig847-pass-model.mjs';
const labels={'cpl-bare':'CPL 無補高','cpl-restored':'CPL 有補高',eepl:'EEPL 反相器供電回授',dcvspg:'DCVSPG 直接輸出'};
const bit=(p,k,f)=>p.get(k)==='1'?1:p.get(k)==='0'?0:f;
export const fig847PassPresets=params=>Object.fromEntries(variants.map(k=>['fig847-pass-'+k,{
 label:'圖 8.47：'+labels[k],
 project:()=>project847Pass(k,bit(params,'a',1),bit(params,'b',0),bit(params,'s',1)),
}]));
