import {rows,cases,valid} from "./model.mjs";
const ink="#26483f",bg="#fffdf7";
const t=(x,y,s,a="")=>'<text x="'+x+'" y="'+y+'" '+a+'>'+s+'</text>';
const stroke=(d,net,a="")=>'<path d="'+d+'" data-net="'+net+'" fill="none" '+a+'/>';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+ink+'"/>';
const earth=(x,y)=>stroke("M"+x+" "+y+"v7m-11 0h22m-18 5h14m-10 5h6","0");
const mid='text-anchor="middle"';
const css='<style>.schem path,.gate-bubble{stroke:'+ink+';stroke-width:2.3;stroke-linejoin:round;stroke-linecap:round}.mos-device path{fill:none}.gate-bubble{fill:'+bg+'}</style>';
const svg=(w,h,alt,body)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+alt+'" font-family="system-ui,sans-serif" font-size="18" fill="'+ink+'"><rect width="'+w+'" height="'+h+'" fill="'+bg+'"/>'+body+'</svg>';
const parts=new Map(rows.map(r=>[r[0],r]));
function circuitBody(symbols){
 const tran=(id,x,y)=>{
  const r=parts.get(id),type=r[5]==="PDEV"?"p":"n";
  return '<g data-mos="'+id+'" data-d="'+r[1]+'" data-g="'+r[2]+'" data-s="'+r[3]+'">'+symbols.transistor({id,type,x,y})+'</g>';
 };
 const cols=[151,271,391,511];
 function bank(n,dy){
  const W="w"+n,left=cols[0],right=cols[3],pre=331,bus=109+dy,ground=226+dy;
  let b=t(18,109+dy,"bank "+n,'font-size="15"')+t(pre,33+dy,"VDD",mid)+stroke("M331 "+(38+dy)+"V"+(45+dy),"vdd")+
   tran("MP"+n,pre,61+dy)+stroke("M331 "+(77+dy)+"V"+bus,W)+dot(pre,bus)+
   stroke("M22 "+(61+dy)+"H279","phi")+t(11,67+dy,"φ",mid)+
   stroke("M"+left+" "+bus+"H565",W)+t(576,bus-8,"W"+n)+stroke("M"+left+" "+ground+"H"+right,"0")+earth(pre,ground)+dot(pre,ground);
  for(const [j,x] of cols.entries()){
   const i=n*4+j,ys=138+dy,yd=195+dy;
   b+=stroke("M"+x+" "+bus+"V"+(ys-16),W)+dot(x,bus)+tran("MS"+i,x,ys)+
    stroke("M"+x+" "+(ys+16)+"V"+(yd-16),"n"+i)+tran("MD"+i,x,yd)+stroke("M"+x+" "+(yd+16)+"V"+ground,"0")+dot(x,ground)+
    stroke("M"+(x-53)+" "+ys+"H"+(x-38),"s"+i)+t(x-62,ys+5,"S"+i,'text-anchor="end"')+
    stroke("M"+(x-53)+" "+yd+"H"+(x-38),"d"+i)+t(x-62,yd+5,"D"+i,'text-anchor="end"');
  }
  return b;
 }
 return '<g class="schem">'+css+bank(0,0)+bank(1,252)+
  stroke("M565 109H629V233H662","w0")+stroke("M565 361H629V259H662","w1")+
  '<circle cx="667" cy="233" r="5" fill="'+bg+'" stroke="'+ink+'" stroke-width="2.3"/><circle cx="667" cy="259" r="5" fill="'+bg+'" stroke="'+ink+'" stroke-width="2.3"/>'+
  stroke("M672 219Q713 219 736 246Q713 273 672 273Q682 246 672 219Z","nand")+
  t(700,252,"H",mid)+stroke("M736 246H763","y")+t(770,253,"Y")+
  t(714,302,"反相輸入 OR ≡ NAND",mid+' font-size="14"')+
  t(714,325,"H：講義標示 HI-skew",mid+' font-size="14"')+
  t(690,350,"網表採 CMOS NAND",mid+' font-size="14"')+
  t(405,519,"每組四條並聯 S、D 串接支路；兩組都沒有時脈控制的底部 NMOS。",mid+' font-size="16"')+'</g>';
}
export function circuit(symbols){return svg(800,537,"圖 9.29：兩組各四條 S、D 串接支路共用預充時脈；W0、W1 接有反相輸入的 OR。",circuitBody(symbols));}
export function plot(result,key){
 const chosen=cases[valid(key)],w=680,h=281,[clk,w0,w1,y,s2,d2,s6,d6]=result.data;
 const names=["φ","W0","W1","Y","D2","D6"], series=[clk,w0,w1,y,d2,d6],colors=["#2c5a86","#17654f","#984b26","#8b3670","#647545","#44516e"];
 const x=n=>62+97.5*n, yAt=(i,v)=>70+35*i-v*10;
 const lines=Array.from({length:7},(_,i)=>stroke("M"+x(i)+" 43V248","tick",'stroke="#dee6df"')+t(x(i),262,String(i),mid)).join("");
 const traces=series.map((s,i)=>{
  const coords=Array.from(result.time,(q,j)=>(j?"L":"M")+x(q*1e9).toFixed(2)+" "+yAt(i,s[j]).toFixed(2)).join("");
  return stroke("M62 "+yAt(i,0)+"H647","axis",'stroke="#a9b9ae"')+
   t(13,yAt(i,.85),names[i],'font-weight="700" fill="'+colors[i]+'"')+stroke(coords,names[i],'stroke="'+colors[i]+'" stroke-width="2" data-trace="'+names[i]+'"');
 }).join("");
 const markers=[result.samples[0],result.samples[3],result.samples[5]].map(s=>
  stroke("M"+x(s.ns)+" 43V247","probe",'stroke="#9a7660" stroke-dasharray="3 3"')+
  [s.v[0],s.v[1],s.v[2],s.v[3],s.v[5],s.v[7]].map((q,i)=>'<circle cx="'+x(s.ns)+'" cy="'+yAt(i,q)+'" r="3" fill="'+colors[i]+'"/>').join("")).join("");
 return svg(w,h,"圖 9.29 模擬：預充與評估時的 φ、W0、W1、Y、D2、D6。",t(14,21,chosen.label,'font-weight="700" font-size="16"')+
 t(655,41,"各列 0–1.8 V",'text-anchor="end" font-size="13"')+lines+markers+traces+t(668,275,"ns",'text-anchor="end"'));
}
