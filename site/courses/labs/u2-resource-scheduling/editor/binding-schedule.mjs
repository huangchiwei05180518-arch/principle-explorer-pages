const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const tx=(x,y,value,props='')=>`<text x="${x}" y="${y}" ${props}>${esc(value)}</text>`;
const rect=(x,y,w,h,props)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" ${props}/>`;
export function bindingSchedule(report,{op=null,beat=1,full=false}={}){
 if(!report?.steps?.[beat-1]||!Number.isSafeInteger(beat))throw Error('拍次超出範圍');
 const units=report.units.filter(u=>u.members.length>0);
 const start=full?0:Math.floor((beat-1)/8)*8;
 const steps=full?report.steps:report.steps.slice(start,start+8);
 const left=100,top=73,cw=83,rh=43,w=Math.max(420,left+steps.length*cw+12),h=top+units.length*rh+28;
 let out=rect(0,0,w,h,'fill="#fffdf7"')+tx(14,24,'完整排程｜目前運算','font-size="17" font-weight="700"')+
 tx(14,45,op?'選取 '+op+'｜① 啟動　· 持續占用　✓ 寫回':'① 啟動　· 持續占用　✓ 寫回');
 steps.forEach((step,i)=>{
  const x=left+i*cw,active=step.beat===beat;
  out+=rect(x,52,cw-2,h-64,active?'fill="#e3f0e8" stroke="#38624d"':'fill="#f5f2e8"');
  out+=tx(x+8,68,'第 '+step.beat+' 拍',active?'font-weight="700"':'');
  units.forEach((u,j)=>{
   const v=step.units.find(x=>x.key===u.key),y=top+j*rh;
   if(!i)out+=tx(14,y+25,u.key,'font-weight="700"');
   if(!v?.op)return;
   const chosen=v.op===op;
   out+=rect(x+4,y+2,cw-10,rh-7,chosen?'rx="4" fill="#fbe5b9" stroke="#614514" stroke-width="2"':'rx="4" fill="#fff" stroke="#a5a99a"');
   out+=tx(x+9,y+17,v.op,chosen?'font-weight="700"':'')+
    tx(x+9,y+31,(v.phase==='start'?'①':'·')+(v.writeEnable?' ✓':''),'font-size="12"');
  });
 });
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="運算單元完整排程" font-family="system-ui,sans-serif" font-size="13" fill="#182c23">${out}</svg>`;
}
