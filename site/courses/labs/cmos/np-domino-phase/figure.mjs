import {coreRows} from "./np-core-model.mjs";
const ink="#244d45", paper="#fbfdf9", mid='text-anchor="middle"';
const label=(x,y,name,attrs="")=>'<text x="'+x+'" y="'+y+'" '+attrs+'>'+name+'</text>';
const line=(d,net,attrs="")=>'<path d="'+d+'" data-net="'+net+'" fill="none" '+attrs+'/>';
const dot=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="'+ink+'"/>';
const svg=(w,h,alt,b)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+alt+'" font-family="system-ui,sans-serif" font-size="16" fill="'+ink+'"><rect width="'+w+'" height="'+h+'" fill="'+paper+'"/>'+b+'</svg>';
export function circuit(symbols){
 const css='<style>.device path,.gate-bubble,.wire{stroke:'+ink+';stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.gate-bubble{fill:'+paper+'}.device path{fill:none}</style>';
 const wire=(d,net)=>line(d,net,'class="wire"');
 const row=new Map(coreRows.map(r=>[r[0],r]));
 const transistor=(id,x,y)=>{
  const r=row.get(id),type=r[5].toLowerCase();
  return '<g class="device" data-d="'+r[1]+'" data-g="'+r[2]+'" data-s="'+r[3]+'">'+symbols.transistor({id,type,x,y})+'</g>';
 };
 const gate=(id,x,y,caption)=>{
  const r=row.get(id), net=r[2], a=x-symbols.gateOffset(r[5].toLowerCase());
  return wire("M"+(a-38)+" "+y+"H"+a,net)+label(a-43,y+5,caption,'text-anchor="end"');
 };
 function stage(i,x,p){
  const a=p?"MPHead"+i:"MPre"+i, b=p?"MPLogic"+i:"MNLogic"+i, c=p?"MDis"+i:"MNFoot"+i;
  const dynamic="x"+i, body="z"+i, pivot=p?244:150;
  return label(x-23,30,i+" · "+(p?"P":"N")+" 級",mid+' font-weight="700"')+
   label(x,64,"VDD",mid)+wire("M"+x+" 69V96","vdd")+transistor(a,x,112)+gate(a,x,112,p?"φ̅":"φ")+
   wire("M"+x+" 128V178",p?body:dynamic)+transistor(b,x,194)+
   (i===1?gate(b,x,194,"A"):wire("M"+(x-70)+" 194H"+(x-symbols.gateOffset(p?"p":"n")),i===2?"x1":"x2"))+
   wire("M"+x+" 210V262",p?dynamic:body)+transistor(c,x,278)+gate(c,x,278,p?"φ̅":"φ")+
   wire("M"+x+" 294V314m-10 0h20m-16 5h12m-8 5h4","0")+
   dot(x,pivot)+wire("M"+x+" "+pivot+"h28",dynamic)+label(x+16,pivot-9,"X"+i);
 }
 return svg(756,390,"N/P/N 簡化接線，X1 直接控制第 2 級，X2 直接控制第 3 級。",css+
  '<rect x="8" y="8" width="238" height="331" rx="8" fill="#f0f7f2"/><rect x="254" y="8" width="238" height="331" rx="8" fill="#f0f7f2"/><rect x="500" y="8" width="248" height="331" rx="8" fill="#f0f7f2"/>'+
  stage(1,148,false)+stage(2,394,true)+stage(3,640,false)+
  wire("M176 150H270V194H324","x1")+wire("M422 244H516V194H570","x2")+
  label(378,367,"每級以一顆電晶體代表講義的邏輯網路；φ̅ 是 φ 的反相。",mid));
}
export function plot(result,active){
 const labels=["φ","φ̅","A","X1","X2","X3"], inks=["#355687","#5a5775","#805d1c","#166951","#814126","#773964"];
 const x=t=>52+t*92, y=(i,v)=>70+i*36-v*13;
 const ticks=Array.from({length:7},(_,i)=>line("M"+x(i)+" 42V255","tick",'stroke="#d5e1da"')+label(x(i),274,String(i),mid)).join("");
 const markers=result.samples.map(r=>line("M"+x(r.ns)+" 42V255","sample",'stroke="#a18469" stroke-dasharray="3 4"')+r.nodes.map((v,i)=>'<circle cx="'+x(r.ns)+'" cy="'+y(i,v)+'" r="2.8" fill="'+inks[i]+'"/>').join("")).join("");
 const series=result.series.map((s,i)=>line("M52 "+y(i,0)+"H604","axis",'stroke="#cad9d0"')+
  label(19,y(i,0)-7,labels[i],'fill="'+inks[i]+'" font-weight="700"')+
  line(Array.from(result.time,(t,j)=>(j?"L":"M")+x(t*1e9).toFixed(2)+" "+y(i,s[j]).toFixed(2)).join(""),labels[i],'stroke="'+inks[i]+'" stroke-width="2" data-trace="'+labels[i]+'"')).join("");
 return svg(651,288,"N/P/N 三級的 ngspice 電壓波形",label(18,25,active?"A 在評估期間上升":"A 保持低電位",'font-weight="700"')+
  label(610,25,"每列 0–1.8 V",'text-anchor="end" font-size="13"')+ticks+series+markers+label(620,274,"ns"));
}
export const raw=({time,series})=>["time_s,phi_V,phib_V,A_V,X1_V,X2_V,X3_V",
 ...Array.from(time,(t,i)=>[t,...series.map(s=>s[i])].join(","))].join("\n")+"\n";
