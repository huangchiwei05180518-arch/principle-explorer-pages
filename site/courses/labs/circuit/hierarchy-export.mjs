// Turn the exact validated simulation plan into a documented standalone SPICE file.
// Comments are metadata; device statements, stimulus and saved nodes stay unchanged.
const safePath=/^[a-z0-9_.:/]+$/i;
const safeNet=/^zn[0-9]+$/;
export function hierarchySpiceFile(plan){
 if(!plan||typeof plan.deck!=='string'||!Array.isArray(plan.signals)||!Array.isArray(plan.logicalNets))
  throw Error('沒有可匯出的階層模擬。');
 const split=plan.deck.indexOf('\n');
 if(split<0)throw Error('模擬網表不完整。');
 const lines=['* Hierarchy: editable U7 six-row compressor tree, teaching MOS only.',
  '* Supply 1.8 V / Level-1 MOS; not a foundry model or measured device.',
  '* To preserve the transient traces in ngspice: ngspice -b -r traces.raw <file.cir>',
  '* Scoped graph signal -> actual SPICE node (logic is flattened).'];
 const validated=(path,net)=>{
  if(typeof path!=='string'||typeof net!=='string'||!safePath.test(path)||!safeNet.test(net))
   throw Error('階層訊號對照名稱不合法。');
  return path+' = '+net;
 };
 for(const [path,net] of plan.logicalNets)lines.push('* NET '+validated(path,net));
 for(const signal of plan.signals)lines.push('* SAVE '+validated(signal.id,signal.net));
 return plan.deck.slice(0,split+1)+lines.join('\n')+'\n'+plan.deck.slice(split+1);
}
