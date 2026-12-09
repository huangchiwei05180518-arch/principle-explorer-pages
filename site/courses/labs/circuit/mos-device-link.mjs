// MOS schematic and teaching layout share IDs from the active project's SPICE graph.
export function findMosDevice(model,id) {
 if(model?.stages)return model.models.map((stage,i)=>{
  const found=findMosDevice(stage,id);
  return found?{...found,stage:i}:null;
 }).find(Boolean)??null;
 for (const side of ['p','n']) {
  const device=model?.[side]?.side?.find(item=>item.id===id);
  if(device)return {id,side,gate:model.alias(device.g),type:side==='p'?'PMOS':'NMOS'};
 }
 return null;
}
export function mosDeviceSelector(root){return root?.id==='transistor-drawing'?'[data-cmos-device]':'[data-device]';}
export function bindMosDevices(root,model,deviceId) {
 if(!root)return;
 for (const node of root.querySelectorAll(mosDeviceSelector(root))) {
  const id=node.dataset.cmosDevice??node.dataset.device,device=findMosDevice(model,id);
  if(!device)continue;
  node.style.pointerEvents='auto';
  node.setAttribute('tabindex','0');
  node.setAttribute('role','button');
  node.setAttribute('aria-label',(device.stage===undefined?'':'第 '+(device.stage+1)+' 級，')+device.type+'，閘極 '+device.gate+'，裝置 '+id);
  node.setAttribute('aria-pressed',String(id===deviceId));
  node.toggleAttribute('data-mos-picked',id===deviceId);
 }
}
