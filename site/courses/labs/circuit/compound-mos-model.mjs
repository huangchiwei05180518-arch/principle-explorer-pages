export function compoundMosGraph(node,emitted){
 const k=node?.type;
 if(k!=='AND'&&k!=='OR')throw Error('僅支援 AND、OR 的兩級 CMOS 展開。');
 const [a,b]=node.pins.map(id=>'z'+id),output='z'+node.id,list=emitted.devices.filter(x=>x.owner===node.id);
 if(list.length!==6||new Set(list.map(x=>x.id)).size!==6)throw Error('網表不是六顆 MOS 的兩級結構。');
 const next=list.filter(d=>d.d===output),ni=next.find(d=>d.polarity==='N'&&d.s==='0'&&d.b==='0'),pi=next.find(d=>d.polarity==='P'&&d.s==='VDD'&&d.b==='VDD');
 if(next.length!==2||!ni||!pi||ni.g!==pi.g||!/^w[0-9]+$/.test(ni.g))throw Error('找不到同一級間節點驅動的輸出反相器。');
 const inter=ni.g,first=list.filter(d=>d!==ni&&d!==pi),series=k==='AND'?'N':'P';
 const inner=first.find(d=>d.polarity===series&&d.d===inter&&/^w[0-9]+$/.test(d.s)&&d.s!==inter)?.s;
 const spec=k==='AND'?[['N',inter,a,inner,'0'],['N',inner,b,'0','0'],['P',inter,a,'VDD','VDD'],['P',inter,b,'VDD','VDD']]:[['N',inter,a,'0','0'],['N',inter,b,'0','0'],['P',inter,a,inner,'VDD'],['P',inner,b,'VDD','VDD']];
 const pool=[...first],take=([polarity,d,g,s,b])=>{
  const i=pool.findIndex(x=>x.polarity===polarity&&x.d===d&&x.g===g&&x.s===s&&x.b===b);
  if(i<0)throw Error('實際 SPICE 接線不符合支援的 NAND／NOR 後接反相器。');
  return pool.splice(i,1)[0];
 };
 const driver=spec.map(take);
 if(!inner||first.some(d=>d.g===inter)||emitted.devices.some(d=>d.owner!==node.id&&[d.d,d.g,d.s].includes(inter)))throw Error('級間網路不屬於所選的兩級閘。');
 const stages=[{kind:k==='AND'?'NAND':'NOR',id:node.id+':'+driver[0].id,devices:driver,inputs:[a,b],output:inter},{kind:'NOT',id:node.id+':'+ni.id,devices:[ni,pi],inputs:[inter],output}];
 return {kind:k,stages,link:{net:inter,driver:stages[0].id,sink:stages[1].id,driverDevices:driver.filter(d=>d.d===inter).map(d=>d.id),sinkDevices:[ni.id,pi.id]},deck:emitted.deck};
}
