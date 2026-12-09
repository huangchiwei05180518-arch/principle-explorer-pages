// A view of the shared binding certificate, not another scheduling model.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const text=(x,y,s,anchor='start',attrs='')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" '+attrs+'>'+esc(s)+'</text>';
const wire=(d,attrs='')=>'<path d="'+d+'" '+attrs+' fill="none"/>';
const point=(x,y)=>x+' '+y;
const rect=(x,y,w,h,props='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" '+props+'/>';
export const beatsPerPage=8;
export function bindingTiming(report,{beat=1,full=false}={}){
 if(!report?.steps?.length||!Number.isInteger(beat)||beat<1||beat>report.steps.length)
  throw Error('沒有可繪製的控制時序或拍次超出範圍。');
 const start=full?1:Math.floor((beat-1)/beatsPerPage)*beatsPerPage+1;
 const steps=full?report.steps:report.steps.slice(start-1,start+beatsPerPage-1);
 const units=report.units.filter(u=>u.members.length>0);
 const allRegs=[...new Set(report.steps.flatMap(s=>s.writeback.map(w=>w.register)))];
 const registers=full?allRegs:allRegs.filter(reg=>steps.some(s=>s.writeback.some(w=>w.register===reg)));
 const labelW=162,stepW=88,right=18,baseY=80,row=29,clockY=baseY,selStart=clockY+row;
 const width=Math.max(336,labelW+steps.length*stepW+right),height=selStart+(units.length+registers.length)*row+44;
 const left=j=>labelW+j*stepW;
 const ix=steps.findIndex(s=>s.beat===beat);
 let out=rect(0,0,width,height,'fill="#fffdf7"')+
  text(14,24,'SEL 與寫回啟用', 'start','font-size="17" font-weight="700"')+
  text(14,44,'每拍末的 CK 上緣：WE = 1 的暫存器才寫入。','start','font-size="12"');
 if(ix>=0)out+=rect(left(ix),51,stepW,height-89,'fill="#e3f0e8" data-active-beat="'+beat+'"');
 for(const [i,s] of steps.entries()){
  const x=left(i);
  out+=text(x+stepW/2,63,'第 '+s.beat+' 拍','middle','font-weight="700"')+
   wire('M'+point(x,67)+'V'+(height-32),'stroke="#d5dfd8" stroke-dasharray="3 3"');
 }
 out+=wire('M'+point(left(steps.length),67)+'V'+(height-32),'stroke="#d5dfd8" stroke-dasharray="3 3"');
 out+=text(14,clockY+4,'CK');
 let ck='M'+point(labelW,clockY);
 steps.forEach((_,i)=>{ck+='H'+(left(i+1)-9)+'v-11h9v11';});
 out+=wire(ck,'stroke="#39597b" stroke-width="1.5"');
 units.forEach((u,j)=>{
  const y=selStart+j*row;
  out+=text(14,y+3,u.key+' SEL');
  for(const [i,step] of steps.entries()){
   const current=step.units.find(a=>a.key===u.key), x=left(i);
   out+=rect(x+3,y-12,stepW-6,22,current?.sel===null?'fill="none" stroke="#aabeba" stroke-dasharray="4 3"':'fill="#eef6ef" stroke="#639181"');
   out+=text(x+stepW/2,y+3,current?.sel===null?'—':current.sel+' · '+current.op,'middle','font-size="12"');
  }
 });
 for(const [j,reg] of registers.entries()){
  const y=selStart+(units.length+j)*row;
  out+=text(14,y+5,'WE '+reg);
  const asserted=steps.map(s=>s.writeback.some(w=>w.register===reg));
  // Represent the enable level throughout this beat; the dot marks its write edge.
  let path='M'+point(left(0),y-(asserted[0]?12:0));
  for(const [i,on] of asserted.entries()){
   const v=y-(on?12:0);
   if(i>0)path+='V'+v;
   path+='H'+left(i+1);
   if(on)out+='<circle cx="'+(left(i+1)-9)+'" cy="'+v+'" r="3" fill="#7b426d" data-write="'+esc(reg)+'" data-beat="'+steps[i].beat+'"><title>'+esc(reg+' = '+steps[i].writeback.find(w=>w.register===reg).value)+'</title></circle>';
  }
  out+=wire(path,'stroke="#7b426d" stroke-width="1.55"');
 }
 if(registers.length<allRegs.length)out+=text(14,height-12,'只列這一段有寫回的暫存器；完整 SVG 包含所有拍。','start','font-size="12"');
 return '<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="SEL 及 WE 時序" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'" font-family="system-ui,sans-serif" font-size="13" fill="#233b38">'+out+'</svg>';
}
