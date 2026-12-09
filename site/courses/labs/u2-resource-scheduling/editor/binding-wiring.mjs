// Draw the selected beat of a sharedBinding report. This is an instructional
// datapath illustration, not synthesized circuitry or an RTL implementation.
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
const attr=(x,k)=>' data-'+k+'="'+esc(x)+'"';
const text=(x,y,s,opts='')=>'<text x="'+x+'" y="'+y+'" '+opts+'>'+esc(s)+'</text>';
const mid=(x,y,s,opts='')=>text(x,y,s,'text-anchor="middle" '+opts);
const clip=(s,n=16)=>s.length>n?s.slice(0,n-1)+'…':s;
const ink={data:'#286457',control:'#853f75',off:'#7f938b'};
const wire=(d,control=false,on=true)=>'<path d="'+d+'" fill="none" stroke="'+(on?(control?ink.control:ink.data):ink.off)+
 '" stroke-width="1.7"'+(control?' stroke-dasharray="5 3"':'')+' data-wire-kind="'+(control?'control':'data')+'"/>';
const rect=(x,y,w,h,fill='white',stroke='#88a79c')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="'+fill+'" stroke="'+stroke+'"/>';
const node=(x,y,w,h,words,on=true)=>rect(x,y,w,h,on?'#f0f7f1':'#f3f3ed',on?'#5d8c80':ink.off)+
 words.map((s,i)=>mid(x+w/2,y+19+i*17,clip(s,w<100?12:20),i===0?'font-weight="700"':'font-size="12"')).join('');
const pad=(x,y,on=true)=>'<circle cx="'+x+'" cy="'+y+'" r="2.25" fill="'+(on?'#fff':'#f3f3ed')+'" stroke="'+(on?ink.data:ink.off)+'"/>';
const ops={ADD:'加法',SUB:'減法',LT:'比較',MUL:'乘法'};
export function bindingWiring(report,{beat=1}={}){
 const step=Number.isInteger(beat)&&report?.steps?.[beat-1];
 if(!step||step.beat!==beat)throw Error('沒有可繪製的資料路徑或拍次超出範圍。');
 const active=step.units.filter(u=>u.op!==null);
 const used=new Set(report.units.filter(u=>u.members.length).map(u=>u.key));
 const idle=step.units.filter(u=>u.op===null&&used.has(u.key)).map(u=>u.key);
 const width=724,height=112+Math.max(active.length,1)*130;
 let svg=rect(0,0,width,height,'#fffdf7','none')+
  text(14,25,'資料路徑｜第 '+beat+' 拍','font-size="17" font-weight="700"')+
  wire('M15 48H44')+text(52,53,'資料')+wire('M120 48H153',true)+text(161,53,'控制')+
  text(235,53,'WE 為 0 時保留暫存器，不在拍末寫入。','font-size="13"');
 if(idle.length)svg+=text(14,76,'本拍閒置：'+idle.join('、'),'font-size="13" fill="#516c63"');
 if(!active.length)svg+=text(14,122,'本拍沒有運算或寫回。');
 for(const [i,u] of active.entries()){
  const y=92+i*130,left=y+57,right=y+84,middle=y+70;
  const written=step.writeback.find(w=>w.register===u.register),WE=u.writeEnable&&Boolean(written);
  const phase=u.phase==='hold'?'持續占用':'開始';
  svg+='<g'+attr(u.key,'unit')+attr(u.register,'register')+attr(Number(WE),'we')+attr(u.sel,'sel')+attr(u.phase,'phase')+'><title>'+
   esc(u.op+' 使用 '+u.key+'；讀 '+u.inputs.join('、')+'；SEL='+u.sel+'；WE='+Number(WE))+'</title>'+
   text(14,y+15,u.key+' · '+u.op+'（'+phase+'）','font-weight="700"')+
   // The diagram shows the two selected operands only. Membership alternatives
   // remain legible in the inspector instead of being drawn as fictional wires.
   '<g'+attr('left','operand')+attr(u.inputs[0],'source')+'>'+rect(14,left-10,116,20)+mid(72,left+5,clip(u.inputs[0]))+
    wire('M130 '+left+'H197')+pad(197,left)+'</g>'+
   '<g'+attr('right','operand')+attr(u.inputs[1],'source')+'>'+rect(14,right-10,116,20)+mid(72,right+5,clip(u.inputs[1]))+
    wire('M130 '+right+'H197')+pad(197,right)+'</g>'+
   // Pair of mux channels and the actually issued unit.
   '<path d="M198 '+(left-16)+' L286 '+(left-3)+' V'+(right+3)+' L198 '+(right+16)+
    'Z" fill="#f0f7f1" stroke="#5d8c80"/>'+mid(235,middle+5,'MUX ×2','font-size="13" font-weight="700"')+
   wire('M286 '+(left+5)+'H340')+wire('M286 '+(right-5)+'H340')+pad(340,left+5)+pad(340,right-5)+
   node(341,middle-22,116,44,[u.key,ops[u.operator]??u.operator])+
   wire('M457 '+middle+'H555',false,WE)+pad(555,middle,WE)+
   node(556,middle-22,148,44,[u.register,WE?'寫入 '+written.value:'保持原值'],WE)+
   wire('M181 '+(y+24)+'H244V'+(left-10),true)+text(181,y+19,'SEL '+u.sel,'font-size="12" fill="#853f75"')+
   wire('M568 '+(y+24)+'H630V'+(middle-22),true,WE)+text(568,y+19,'WE = '+Number(WE),'font-size="12" fill="#853f75"')+
   '</g>';
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" width="'+width+'" height="'+height+'" role="img" aria-label="目前拍次的資料與控制接線示意" font-family="system-ui,sans-serif" font-size="13" fill="#233b38">'+svg+'</svg>';
}
