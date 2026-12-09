export const views=Object.freeze(['bench','agent']);
const graph=Object.freeze([
 ['pull','sequencer','driver','交付交易'],
 ['drive','driver','dut','經 driver 的 vi 驅動'],
 ['sample','dut','monitor','經 monitor 的 vi 觀察'],
 ['publish','monitor','analysis','分送重組後的交易']
].map(([id,from,to,label])=>Object.freeze({id,from,to,label})));
export function state(view){return Object.freeze({view:view==='agent'?'agent':'bench',paths:graph});}
